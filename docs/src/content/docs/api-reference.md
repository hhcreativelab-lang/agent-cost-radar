---
title: API reference
description: Complete v1 HTTP API for ingesting events and querying insights. Use directly or via the SDK.
---

> **Status:** Draft for v1.0 (planned 2026-Q3). Event schema fields are forward-compatible — new optional fields may be added without bumping the version.

## Base URL

```
https://api.agentcostradar.com/v1
```

For local dev or self-hosted: `http://localhost:8787/v1`.

## Authentication

All requests require `Authorization: Bearer <api_key>` header.

API keys have prefix `acr_live_` (production) or `acr_test_` (sandbox).

```http
POST /v1/events HTTP/1.1
Host: api.agentcostradar.com
Authorization: Bearer acr_live_abc123...
Content-Type: application/json
```

---

## POST /v1/events

Ingest one or more usage events from an instrumented LLM client.

### Request — single event

```json
{
  "ts": "2026-05-14T19:35:00.123Z",
  "project": "my-app",
  "model": "claude-sonnet-4-5",
  "input_tokens": 1234,
  "output_tokens": 567,
  "cost_usd": 0.012345,
  "latency_ms": 842,
  "agent_id": "researcher-v2",
  "conversation_id": "conv_abc123",
  "metadata": {
    "user_id_hash": "sha256:...",
    "feature": "search"
  }
}
```

### Request — batch (preferred — up to 1000 events per request)

```json
{
  "events": [
    { "ts": "...", "project": "...", "model": "...", "input_tokens": 1, "output_tokens": 1, "cost_usd": 0.0 },
    { "ts": "...", "project": "...", "model": "...", "input_tokens": 1, "output_tokens": 1, "cost_usd": 0.0 }
  ]
}
```

### Response — `202 accepted`

```json
{
  "accepted": 1,
  "rejected": 0,
  "request_id": "req_xyz789"
}
```

### Response — `400 invalid_event`

```json
{
  "error": "invalid_event",
  "details": "field 'model' is required",
  "rejected_indexes": [3]
}
```

---

## Event schema

| Field | Type | Required | Description |
|---|---|---|---|
| `ts` | ISO 8601 string | yes | UTC timestamp of the LLM call |
| `project` | string | yes | Project slug (set via `init(project=...)`) |
| `model` | string | yes | Model name (e.g. `claude-sonnet-4-5`, `gpt-4o`) |
| `input_tokens` | integer | yes | Prompt tokens (incl. cached) |
| `output_tokens` | integer | yes | Completion tokens |
| `cost_usd` | float | yes | Computed cost in USD (6 decimal places) |
| `latency_ms` | integer | no | Round-trip latency in milliseconds |
| `agent_id` | string | no | Optional agent role identifier |
| `conversation_id` | string | no | Logical conversation grouping |
| `cache_read_tokens` | integer | no | cache read tokens (Anthropic) |
| `cache_write_tokens` | integer | no | cache write tokens (Anthropic) |
| `provider` | string | no | `anthropic` \| `openai` \| `azure` \| custom |
| `metadata` | object | no | user-defined tags (≤ 8 KB serialized) |

---

## GET /v1/events

Query historical events with filters.

### Query parameters

| Param | Type | Description |
|---|---|---|
| `project` | string | required. project slug |
| `from` | ISO 8601 | optional. inclusive start timestamp |
| `to` | ISO 8601 | optional. exclusive end timestamp |
| `model` | string | optional. filter by model |
| `agent_id` | string | optional. filter by agent |
| `limit` | integer | optional. 1-1000. default 100 |
| `cursor` | string | optional. pagination cursor from previous response |

### Response

```json
{
  "events": [ /* event objects */ ],
  "next_cursor": "evt_abc..."
}
```

If `next_cursor` is `null`, there are no more results.

---

## GET /v1/insights

Returns AI-generated cost optimization insights for a project.

### Query parameters

| Param | Type | Description |
|---|---|---|
| `project` | string | required. project slug |
| `period` | string | optional. `7d` (default) \| `14d` \| `30d` |

### Response

```json
{
  "project": "my-app",
  "period": "2026-05-07/2026-05-14",
  "total_cost_usd": 124.56,
  "insights": [
    {
      "kind": "model_downgrade",
      "agent_id": "classifier",
      "current_model": "claude-opus-4-5",
      "suggested_model": "claude-haiku-4-5",
      "sample_size": 1240,
      "savings_usd_per_month": 89.50,
      "confidence": "high",
      "rationale": "78% of calls have output ≤50 tokens; closed-set classification pattern."
    }
  ]
}
```

See [routing recommendations](/concepts/routing-recommendations/) for the heuristics behind each insight kind.

---

## Rate limits

| Tier | events/minute | burst |
|---|---|---|
| free | 1,000 | 5,000 |
| pro | 50,000 | 200,000 |
| team | 200,000 | 800,000 |
| enterprise | unlimited | — |

429 responses include `Retry-After` header in seconds.

---

## Errors

| Code | meaning |
|---|---|
| 400 | invalid event payload |
| 401 | missing or invalid API key |
| 403 | project not allowed for this key |
| 413 | batch too large (> 1000 events or > 5 MB) |
| 429 | rate limit exceeded |
| 5xx | transient — SDK retries with exponential backoff |

---

## SDK responsibilities

If you build your own SDK against this API, the recommended behavior is:

1. **buffer + batch** — accumulate events in memory, flush every 5 s or 100 events.
2. **retry on 5xx / 429** — exponential backoff with jitter, max 3 attempts.
3. **never block the user's LLM call** — instrumentation runs after response, async.
4. **drop on overflow** — if buffer > 10K events (server unreachable), log a warning and drop oldest.

The official Python and JavaScript SDKs do all of the above out of the box.

## Versioning

The API surface is versioned in the URL path (`/v1/`). Within a major version, fields are forward-compatible: we may add optional fields, but never remove or change the meaning of existing required fields. Breaking changes go to `/v2/` with a deprecation window of at least 6 months.
