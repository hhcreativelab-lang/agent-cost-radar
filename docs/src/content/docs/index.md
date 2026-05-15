---
title: Agent Cost Radar
description: Open source LLM cost observability + routing recommendations. 3-line drop-in SDK for Anthropic and OpenAI.
template: splash
hero:
  tagline: Stop guessing what your AI actually costs. Track every call, attribute by agent, get routing recommendations.
  actions:
    - text: Quickstart (Python)
      link: /quickstart/python/
      icon: right-arrow
      variant: primary
    - text: View on GitHub
      link: https://github.com/hhcreativelab-lang/agent-cost-radar
      icon: external
      variant: secondary
---

## What is ACR

Agent Cost Radar is an open-source SDK + API for tracking what your LLM agents cost in production. Drop in 3 lines, get a per-agent / per-conversation / per-user breakdown, plus routing recommendations (Haiku vs Sonnet vs Opus) when we detect waste.

```python
import acr
acr.init(api_key="acr_live_...", project="my-app")
# every anthropic.messages.create() now auto-tracked
```

## Why this exists

AI bills come like restaurant bills with no itemization — one big total, no breakdown. You can't optimize what you can't see. ACR shows you the line items.

| You see | You can act |
|---|---|
| `researcher` agent burned $89 yesterday | Move it to Haiku, save 90% |
| `/api/summarize` endpoint cost $200 last week | Add prompt caching |
| User `u_42` consumed 30% of all spend | Add per-user rate limit |

## Features

- **3-line SDK** — Python and JavaScript, MIT licensed
- **Auto-instrumentation** — wraps the official LLM clients, no manual tracking
- **Per-agent attribution** — tag each instrumented client with `agent_id`
- **Routing recommendations** — detect when a cheaper model would suffice
- **Free tier** — 1,000 events/month, no credit card
- **Self-hostable** — run the API on your own infrastructure

## Pricing

- **Free** — 1K events/month
- **Pro** — $29/month — 100K events, 90-day retention
- **Team** — $99/month — 1M events, unlimited seats, 1-year retention

Compare to incumbents at ~$85/mo for similar features — see [billing](/billing/).

## Status

Beta — Week 1 of public development. Show HN coming Day 16. SDK API surface is stable; on-the-wire schema may add fields before v1.0 (forward-compatible).

## Get started

Pick your language:

- **[Python quickstart](/quickstart/python/)** — pip install + 3 lines
- **[JavaScript quickstart](/quickstart/javascript/)** — npm install + 3 lines

Already running? Read **[cost attribution](/concepts/cost-attribution/)** to understand how the breakdown works.
