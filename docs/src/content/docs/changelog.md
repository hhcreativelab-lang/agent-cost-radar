---
title: Changelog
description: Version history for the Agent Cost Radar SDK and API.
---

> Auto-generated from git tags during the build. Manual edits in this file are overwritten.

## Unreleased

- Docs site (this site!) — Astro + Starlight, deployed on serverless infrastructure
- LangChain integration callback handler (Python + JS)

## 0.1.0 — 2026-05-14

Initial public alpha.

### Added

- Python SDK: `agent-cost-radar` on PyPI
  - `acr.init(api_key=..., project=...)` initialization
  - `acr.instrument(client)` auto-wraps Anthropic and OpenAI SDKs
  - `acr.track(event)` manual tracking for custom providers
  - `acr.flush()` force-flush before exit
  - Buffered batched ingestion (every 5s or per 100 events)
  - Non-blocking instrumentation (LLM calls never wait on tracking)
  - Zero runtime dependencies (uses stdlib `urllib`)
  - `[anthropic]` and `[openai]` extras for auto-instrumentation
- JavaScript / TypeScript SDK: `@aimayak/acr-sdk` on npm
  - `new ACR({ apiKey, project })` initialization
  - `acr.instrument(client, { agentId? })` auto-wraps clients
  - `acr.track(event)` manual tracking
  - `await acr.flush()` force-flush before exit
  - Same buffered batched semantics as Python
  - Full TypeScript types preserved through `instrument()`
  - Zero required runtime dependencies (uses native `fetch`)
- HTTP API v1
  - `POST /v1/events` ingest single or batch (up to 1000 per request)
  - Forward-compatible event schema
  - Bearer token authentication (`acr_live_` / `acr_test_` prefixes)
  - Rate limits per plan
- Landing page deployed
- Free tier: 1,000 events / month, 30-day retention

### Known limitations

- `GET /v1/events` query API — planned Week 3
- `GET /v1/insights` recommendation API — planned Week 4
- Real-time dashboard streaming — planned 2026-Q3
- Cohere, Mistral, Vertex provider auto-instrumentation — planned post-v1.0

## How versioning works

We follow semantic versioning:

- **Patch** (0.1.x) — bug fixes, new optional event fields, new model price entries
- **Minor** (0.x.0) — new SDK features, new endpoints, new integrations (forward-compatible)
- **Major** (x.0.0) — breaking changes (rare; with 6-month deprecation window)

The on-the-wire schema is forward-compatible within a major version: we add optional fields, never remove or change required ones.

## Stay updated

- Subscribe to releases on the GitHub repo
- Follow the project for announcements
