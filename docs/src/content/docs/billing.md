---
title: Billing & pricing
description: Free, Pro, and Team plan details. Pricing on-record. No hidden fees, no upsells.
---

ACR pricing is on-record. We charge for events ingested + retention. No per-seat fees on Pro, no pay-per-feature.

## Plans

| | Free | Pro | Team |
|---|---|---|---|
| **Price** | $0 / month | $29 / month | $99 / month |
| **Events** | 1,000 / month | 100,000 / month | 1,000,000 / month |
| **Retention** | 30 days | 90 days | 1 year |
| **Projects** | 3 | 10 | unlimited |
| **Seats** | 1 | 5 | unlimited |
| **Routing recommendations** | weekly | daily | real-time |
| **Self-hosted option** | yes (open source) | yes | yes |
| **Email support** | community | yes | priority |
| **SSO / SAML** | no | no | add-on |

Need more? **Enterprise** plans are custom — reach out.

## What counts as an event?

One LLM call = one event. Streaming counts as one event (the event ships when the stream completes).

Embeddings count as one event each.

If you batch multiple LLM calls in one request to the API, each LLM call still counts as one event.

## Self-hosted

The API is open source (MIT). You can run it on your own infrastructure with no event limits and no fee.

When self-hosting, you still get the SDK for free (it's the same code). The dashboard is also open source.

We charge for the hosted version because most teams prefer not to manage the database, queue, and dashboard. If you do prefer to self-host, you're never blocked from doing so.

## Comparison to incumbents

A common reference point is Helicone (~$85/month for similar features at comparable volume). Langfuse and Langsmith are in a similar range.

ACR Pro is **$29/month for 100K events**. The math:

- 100K events ≈ 3,300 LLM calls per day
- That's roughly enough for a small team's production workload
- 3x cheaper than the incumbent at the same volume

We can do this because the SDK is open source (no sales motion needed), the API runs on serverless infrastructure (low fixed cost), and we don't run an outbound sales team.

## Free tier philosophy

The Free tier is meant to be enough to actually use ACR for a side project or early prototype. Not a 7-day trial, not a 100-event "look around" — actually usable.

1,000 events / month = ~33 events / day = enough to track every call from a personal LLM tool or a tiny SaaS.

If you cross the limit, the SDK doesn't break — it just stops shipping events for the rest of the month. We send you a notice with an upgrade link, no surprises.

## Data handling

What we store:

- Event metadata (timestamp, model, tokens, cost, agent_id, conversation_id, hashed user_id)
- Aggregated stats per project / agent / conversation

What we **don't** store:

- Prompt content (unless you opt in to `record_payload`, off by default)
- Completion content (same)
- Raw user identifiers (only hashes — your responsibility to hash before sending)
- Provider API keys (the SDK never reads them)

Retention: events are deleted automatically after the retention window for your plan. Aggregates older than 1 year are pruned.

## Payment

Stripe-backed checkout. Monthly billing, cancel anytime. Annual discount available on Pro and Team (15% off).

## Refunds

Pro-rated refund within 14 days of the first charge, no questions asked. Email us.

## FAQ

**Will I be auto-upgraded if I exceed the limit?**
No. The SDK stops shipping new events for the rest of the month. We email you. You decide whether to upgrade.

**Can I downgrade?**
Yes, anytime. Effective at the next billing cycle. Old events stay until their retention window expires.

**Do you have a startup discount?**
Yes — 50% off Pro for the first year for teams under $1M ARR. Email us.

**Do you have a non-profit discount?**
Yes — Free tier limits are doubled for verified non-profits.

## Next

- [FAQ](/faq/) — common questions
- [Quickstart](/quickstart/python/) — get tracking
