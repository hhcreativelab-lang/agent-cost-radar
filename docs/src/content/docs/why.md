---
title: Why ACR
description: The problem ACR solves, why existing tools miss it, and what makes the design different.
---

## The problem

You ship an AI feature. The bill arrives. It's $4,200 for the month. You look at the dashboard from your provider — one number. No breakdown by agent, no breakdown by user, no breakdown by endpoint.

You can't optimize what you can't see.

## What existing tools miss

| Tool | Tracks | Misses |
|---|---|---|
| Provider dashboard | Total spend, model split | Agent / user / endpoint attribution |
| OpenTelemetry | Generic spans | Cost in $, routing advice |
| Helicone, Langfuse, Langsmith | Lots — but $85+/mo, vendor SDK lock-in | Cheap tier, easy switch |

We built ACR because none of these gave us a fast path: drop in 3 lines, get the per-agent breakdown, ship.

## What ACR gives you

1. **Cost attribution** — every call tagged with `model`, `project`, `agent_id`, `conversation_id`, `user_id_hash`, `cost_usd`.
2. **Routing recommendations** — we detect patterns like "78% of `classifier` calls use Opus for a yes/no answer" and suggest Haiku.
3. **A free tier that's actually free** — 1K events/month, no card, no expiry.
4. **Self-hostable** — the API is open source. Run it on your own infrastructure if you don't want to send data anywhere.

## Design principles

- **Non-blocking instrumentation** — your LLM call returns first. Tracking happens after, in the background. A network blip on our side cannot break your app.
- **Forward-compatible schema** — we add optional fields, never break required ones.
- **Provider-neutral** — Anthropic, OpenAI, custom HTTP — same event shape.
- **MIT license, no CLA** — fork it, vendor it, ship it.

## When NOT to use ACR

- You only call one model with one prompt and don't care which agent did it. (Just use the provider dashboard.)
- You need full distributed tracing across non-LLM services. (Use OpenTelemetry; ACR can run alongside.)
- You're operating at billions of events/day. (We're optimized for the long tail of teams running 1K-10M events/day.)

## How we make money

Free tier funded by Pro and Team. Pro and Team funded by teams who could self-host but prefer not to manage the database. We don't sell your data, we don't show ads, we don't upsell models.

Read the [billing details](/billing/) — pricing is on-record.
