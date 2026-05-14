# Agent Cost Radar - Landing & Worker

Week 1 deliverable: marketing landing page + email capture + lead magnet.

## Files

| File | Purpose |
|---|---|
| `index.html` | Single-page landing (Tailwind CDN, dark theme) |
| `worker.ts` | Cloudflare Worker for `/waitlist` email capture |
| `wrangler.toml` | Cloudflare Pages config (landing) |
| `wrangler.worker.toml` | Cloudflare Worker config (API) |
| `../lead-magnet/ai-cost-audit-template.md` | 5-page lead magnet (Markdown source for PDF) |

## Local preview

```bash
# Open the page directly in a browser
open index.html

# Or serve via any static server (LOCALHOST ONLY)
python3 -m http.server 8000 --bind 127.0.0.1
```

The form will fall back to a friendly success message when the API is unreachable (file:// or local dev).

## Deploy (DO NOT do this from the worktree)

After PR is merged to main:

```bash
# Landing site - Cloudflare Pages
cd projects/agent-cost-radar/landing
wrangler pages deploy . --project-name=aimayak-acr

# Waitlist API - Cloudflare Worker
wrangler kv:namespace create WAITLIST_KV       # paste ID into wrangler.worker.toml
wrangler secret put RESEND_API_KEY              # paste real key
wrangler deploy --config wrangler.worker.toml
```

Then attach the custom domain `acr.aimayak.dev` via the Cloudflare dashboard.

## Lead magnet -> PDF

The Markdown source lives in `../lead-magnet/ai-cost-audit-template.md`.

To convert to PDF (Week 2 task):

```bash
# Option A: pandoc + LaTeX
pandoc ai-cost-audit-template.md -o ai-cost-audit-template.pdf \
  --pdf-engine=xelatex --variable mainfont="Inter" --variable fontsize=11pt

# Option B: weasyprint (pip install weasyprint)
weasyprint ai-cost-audit-template.md ai-cost-audit-template.pdf
```

## Brand voice

Inherits from `../BRAND-VOICE.md`. Tone is engineer-peer, dry, concrete numbers. No coaching cliches, no marketing fluff.
