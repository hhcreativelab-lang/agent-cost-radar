/**
 * Agent Cost Radar - Email capture Worker
 *
 * Cloudflare Worker that handles waitlist signups from the landing page.
 *
 * Endpoints:
 *   POST /waitlist  - capture email, store in KV, send confirmation
 *   GET  /health    - liveness probe
 *
 * Bindings (configured in wrangler.toml):
 *   - WAITLIST_KV: KV namespace for email storage
 *   - RESEND_API_KEY: secret for transactional email (placeholder)
 *   - LANDING_ORIGIN: allowed CORS origin (e.g. https://acr.aimayak.dev)
 *
 * Storage layout:
 *   KV key:   waitlist:{sha256(email)}
 *   KV value: JSON { email, source, ts, ip_hash, ua_hash }
 *
 * Privacy: we hash IP + UA to avoid storing raw PII in KV.
 */

export interface Env {
    WAITLIST_KV: KVNamespace;
    RESEND_API_KEY: string;
    LANDING_ORIGIN: string;
}

interface WaitlistPayload {
    email: string;
    source?: string;
}

interface WaitlistRecord {
    email: string;
    source: string;
    ts: string;
    ip_hash: string;
    ua_hash: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
    async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
        const url = new URL(request.url);

        // CORS preflight
        if (request.method === 'OPTIONS') {
            return new Response(null, {
                status: 204,
                headers: corsHeaders(env),
            });
        }

        // Health check
        if (url.pathname === '/health' && request.method === 'GET') {
            return json({ ok: true, ts: new Date().toISOString() }, 200, env);
        }

        // Waitlist capture
        if (url.pathname === '/waitlist' && request.method === 'POST') {
            return handleWaitlist(request, env);
        }

        return json({ error: 'not_found' }, 404, env);
    },
};

async function handleWaitlist(request: Request, env: Env): Promise<Response> {
    let payload: WaitlistPayload;

    try {
        payload = (await request.json()) as WaitlistPayload;
    } catch {
        return json({ error: 'invalid_json' }, 400, env);
    }

    const email = (payload.email || '').trim().toLowerCase();
    const source = (payload.source || 'unknown').slice(0, 64);

    if (!EMAIL_REGEX.test(email)) {
        return json({ error: 'invalid_email' }, 400, env);
    }

    // Rate-limit safety: derive a stable key from email so duplicates are no-ops
    const emailHash = await sha256(email);
    const key = `waitlist:${emailHash}`;

    const existing = await env.WAITLIST_KV.get(key);
    if (existing) {
        return json({ success: true, status: 'already_subscribed' }, 200, env);
    }

    // Hash IP + UA to keep KV PII-clean
    const ip = request.headers.get('cf-connecting-ip') || '0.0.0.0';
    const ua = request.headers.get('user-agent') || 'unknown';
    const ipHash = (await sha256(ip)).slice(0, 16);
    const uaHash = (await sha256(ua)).slice(0, 16);

    const record: WaitlistRecord = {
        email,
        source,
        ts: new Date().toISOString(),
        ip_hash: ipHash,
        ua_hash: uaHash,
    };

    await env.WAITLIST_KV.put(key, JSON.stringify(record));

    // Fire confirmation email (best-effort, don't block on failure)
    sendConfirmationEmail(email, env).catch((err) => {
        console.error('[acr] confirmation email failed:', err);
    });

    return json({ success: true, status: 'subscribed' }, 200, env);
}

/**
 * Send a confirmation email via Resend.
 * Placeholder implementation - swap RESEND_API_KEY in wrangler secrets to enable.
 */
async function sendConfirmationEmail(email: string, env: Env): Promise<void> {
    if (!env.RESEND_API_KEY || env.RESEND_API_KEY.startsWith('placeholder')) {
        // Dev / placeholder mode - log only
        console.log('[acr] would send confirmation to:', email);
        return;
    }

    const body = {
        from: 'Cost Radar <hello@acr.aimayak.dev>',
        to: [email],
        subject: "You're on the Cost Radar waitlist",
        text: [
            "Thanks for signing up.",
            "",
            "We'll email you the moment alpha access opens - likely within the next 14 days.",
            "",
            "While you wait: the AI Cost Audit Template is free to grab here:",
            "https://acr.aimayak.dev/lead-magnet",
            "",
            "It walks you through a 30-minute self-audit and usually surfaces $200-500/mo of savings on a typical small AI startup bill.",
            "",
            "- The Cost Radar team",
        ].join('\n'),
    };

    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const text = await res.text();
        throw new Error(`resend ${res.status}: ${text}`);
    }
}

// ---- helpers ----

function corsHeaders(env: Env): Record<string, string> {
    const origin = env.LANDING_ORIGIN || '*';
    return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
    };
}

function json(body: unknown, status: number, env: Env): Response {
    return new Response(JSON.stringify(body), {
        status,
        headers: {
            'Content-Type': 'application/json',
            ...corsHeaders(env),
        },
    });
}

async function sha256(input: string): Promise<string> {
    const buf = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}
