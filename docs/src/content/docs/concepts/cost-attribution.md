---
title: Cost attribution
description: How ACR breaks down LLM cost by agent, conversation, user, and endpoint — and why each dimension matters.
---

## The mental model

Every LLM call you make becomes one **event** in ACR. An event is a row of structured data:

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

The dashboard slices these events along the dimensions you care about.

## The five dimensions

| Dimension | Where it comes from | Question it answers |
|---|---|---|
| `project` | `acr.init(project=...)` | "Which app cost what?" |
| `model` | The provider client (auto-detected) | "Are we on the right tier?" |
| `agent_id` | Tag passed to `instrument(..., agent_id=...)` | "Which sub-agent burns budget?" |
| `conversation_id` | Tag passed per-call (or auto-derived) | "Which session was expensive?" |
| `metadata.user_id_hash` | You pass it (always hashed) | "Which user runs hot?" |

You don't have to use all of them. The minimum is `project` + `model` (auto-detected). Add `agent_id` when you have multiple agents. Add `conversation_id` when you want session-level analysis. Add `user_id_hash` when you need per-user economics.

## Why hash user IDs

We never want raw PII (email, name, phone) in the event stream. The SDK does not collect it automatically, and we recommend always hashing user identifiers before passing them in:

```python
import hashlib
user_id_hash = "sha256:" + hashlib.sha256(user.email.encode()).hexdigest()

acr.track({
    "model": "claude-sonnet-4-5",
    "input_tokens": 1234,
    "output_tokens": 567,
    "cost_usd": 0.012,
    "metadata": {"user_id_hash": user_id_hash},
})
```

The hash is stable (same user → same hash), so per-user analysis still works without ever exposing the raw email. See [data governance](/billing/#data-handling) for the full handling policy.

## Cost computation

Cost is computed in the SDK at the time of the call, using the public price for the model you ran. We update the price table whenever providers change rates (typically same-day). For self-hosted deployments, you can override the price table — see [API reference](/api-reference/).

For Anthropic models with prompt caching, ACR breaks out:

- `input_tokens` — total prompt tokens (incl. cached)
- `cache_read_tokens` — cached portion (cheap)
- `cache_write_tokens` — cache write portion (premium)

This means routing recommendations can spot "you're paying premium write cost on every call because the cache TTL is too short" — see [routing recommendations](/concepts/routing-recommendations/).

## Conversation grouping

Setting `conversation_id` lets you analyze multi-turn flows as a unit:

```python
client.messages.create(
    model="claude-sonnet-4-5",
    messages=[...],
    extra_headers={"x-acr-conversation-id": "conv_abc"},  # picked up by SDK
)
```

Or pass it via the `track()` API for full control. The dashboard then shows total cost per conversation, average turns, and which conversations were outliers.

## What we DON'T track

- Prompt or completion content (unless you opt in via the explicit `record_payload=True` setting — disabled by default).
- Raw user identifiers (always hash before sending).
- Provider API keys (the SDK never reads them).

This is a hard line. If you find a case where the SDK collects something it shouldn't, file an issue — we treat that as a security bug.

## Next

- **[Routing recommendations](/concepts/routing-recommendations/)** — how we turn the breakdown into actionable advice
- **[API reference](/api-reference/)** — the full event schema for self-hosted or custom integrations
