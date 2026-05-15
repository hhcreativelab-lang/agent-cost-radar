---
title: FAQ
description: Common questions about Agent Cost Radar — what it does, what it doesn't, and how it compares.
---

## General

### What does ACR do?

It tracks every LLM call your app makes, attributes the cost by agent / conversation / user, and tells you when a cheaper model would suffice.

### What does ACR NOT do?

- It doesn't store prompt or completion content (unless you opt in).
- It doesn't auto-route between models. Recommendations are advisory.
- It doesn't replace observability tools for non-LLM services. Run it alongside.

### Is it open source?

Yes — MIT license. SDK, API, and dashboard. The hosted version is paid because most teams don't want to manage the infrastructure.

### Which providers are supported?

Anthropic and OpenAI out of the box (auto-instrumentation). Azure OpenAI works via the OpenAI SDK. Custom providers work via the manual `track()` API.

### Which languages have an SDK?

Python and JavaScript / TypeScript. Other languages can use the HTTP API directly.

## SDK

### Will instrumentation slow down my LLM calls?

No. Instrumentation runs after the LLM call returns, in the background. The buffer is in-process; events are flushed every 5 seconds or per 100 events.

### What happens if your API is down?

The SDK buffers events locally (up to 10K). When the API comes back, the buffer flushes. If the buffer fills up because the API is unreachable for an extended period, oldest events are dropped (with a warning log).

Your LLM calls are never blocked.

### Does the SDK send any data on import?

No. Nothing leaves your process until you call `init()` and make your first LLM call.

### Can I use it offline?

The SDK keeps buffering. The events ship when network connectivity is restored.

### Does it work in serverless (Lambda, Workers, Vercel)?

Yes. Call `acr.flush()` (Python) or `await acr.flush()` (JS) at the end of your handler so events ship before the runtime freezes.

### How do I disable it without removing the code?

Don't call `init()`, or pass `api_key=None`. The SDK becomes a no-op.

### Does it support TypeScript?

Yes. Full types ship in the package. `instrument()` preserves the underlying SDK's types.

## Cost & pricing

### How is cost computed?

The SDK looks up the price for your `(model, token_type)` in its built-in price table. Pricing matches the public rates for each provider.

### What if I use a model the SDK doesn't recognize?

The event still ships, but `cost_usd` is `null`. You can supply a price override in your config, or wait for the next SDK release.

### Are prompt-cached tokens cheaper?

Yes — for Anthropic, cached reads are roughly 10% of normal input cost. ACR captures `cache_read_tokens` and `cache_write_tokens` separately so the displayed cost reflects this.

### How accurate is the cost number?

It matches your provider invoice within a fraction of a cent for known models. The discrepancy comes from rounding (we round to 6 decimal places per event, the provider rounds at invoice time).

## Privacy & security

### Do you store my prompts?

No. Not by default. There's an opt-in setting `record_payload=True` for debugging, but it's off out of the box and we recommend keeping it off in production.

### Do you store user identifiers?

Only hashed values. The SDK doesn't auto-collect anything; you pass `user_id_hash` explicitly via `metadata`. We recommend SHA-256 of email or your internal user ID.

### Where is data stored?

Hosted version: serverless infrastructure with US and EU regions. You can request EU-only storage on the Team plan.

Self-hosted: your infrastructure, your call.

### Are you GDPR compliant?

Yes. We process pseudonymized data (no raw PII) and offer EU-only storage. DPA available on request.

### Are you SOC 2?

Working on it. SOC 2 Type II in progress, ETA Q4 2026. Contact us for current security posture.

## Comparison

### How is this different from Helicone / Langfuse / Langsmith?

We're cheaper at most volumes, fully open source (Helicone has paid features locked even self-hosted), and focus on the cost-attribution + routing-recommendation use case rather than full observability.

If you need full distributed tracing, prompt versioning, and an evaluation suite, those tools are more complete. If you want to know what your AI costs and where to cut, ACR is faster to set up.

### How is this different from OpenTelemetry / Datadog?

OpenTelemetry is generic; you'd build the cost-tracking layer yourself. ACR is purpose-built and ships with provider-aware price tables and routing heuristics.

You can run ACR alongside OpenTelemetry — they don't conflict.

### How is this different from the provider's dashboard?

The provider shows you total spend by model. ACR shows it broken down by your application's structure (agent, conversation, user, endpoint), which is the level you actually act on.

## Self-hosting

### How hard is it to self-host?

Single-binary or Docker container. Requires SQLite or Postgres. Setup in under 30 minutes.

### Do you support self-hosted prices?

We don't charge for the open-source version. You can run it forever for free. We only charge for the hosted version (which most teams prefer because they don't want to manage the database).

### Can I migrate from hosted to self-hosted?

Yes. Export your data via the API and import into your self-hosted instance. We'll publish a migration script.

## Roadmap

### When is v1.0?

Planned 2026-Q3. The SDK API is already stable; v1.0 will lock the on-the-wire schema.

### What's next?

Real-time alerts, budget caps, more provider integrations (Cohere, Mistral, Vertex), and a free Slack/Discord bot for daily cost summaries.

### How do I request a feature?

Open an issue on GitHub. Tag it `feature-request`.

## Contact

- GitHub: [hhcreativelab-lang/agent-cost-radar](https://github.com/hhcreativelab-lang/agent-cost-radar)
- Email: hello@agentcostradar.com (responses within 24h on weekdays)
