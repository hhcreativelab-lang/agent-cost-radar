---
title: Python quickstart
description: Track LLM cost from Python in under 3 minutes. Drop in 3 lines, no manual tracking.
---

Get from zero to a tracked LLM call in under 3 minutes.

## 1. Install

```bash
pip install agent-cost-radar
```

Optional extras for auto-instrumentation:

```bash
pip install 'agent-cost-radar[anthropic]'   # auto-wrap Anthropic SDK
pip install 'agent-cost-radar[openai]'      # auto-wrap OpenAI SDK
```

The base package has zero runtime dependencies (uses stdlib `urllib`).

## 2. Get an API key

Sign up at the dashboard and create a project. You'll get an `acr_live_...` key (or `acr_test_...` for a sandbox).

For local development, you can also point the SDK at a self-hosted endpoint — see the `base_url` option below.

## 3. Initialize + instrument

```python
import acr
from anthropic import Anthropic

acr.init(api_key="acr_live_...", project="my-app")

client = acr.instrument(Anthropic())

# Every messages.create() call is auto-tracked.
response = client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
)
```

That's it. Every call ships an event with `model`, `input_tokens`, `output_tokens`, `cost_usd`, `latency_ms`.

## 4. Tag by agent (multi-agent systems)

If you run multiple agents, tag each instrumented client:

```python
researcher = acr.instrument(Anthropic(), agent_id="researcher")
writer     = acr.instrument(Anthropic(), agent_id="writer")
critic     = acr.instrument(Anthropic(), agent_id="critic")
```

The dashboard then breaks down spend by agent — see exactly who's burning budget.

## 5. OpenAI

Same pattern:

```python
import acr
from openai import OpenAI

acr.init(api_key="acr_live_...", project="my-app")
client = acr.instrument(OpenAI())

client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello"}],
)
```

## 6. Manual tracking (custom providers)

If you're using a custom provider or want explicit control:

```python
import acr
acr.init(api_key="acr_live_...", project="my-app")

acr.track({
    "model": "claude-sonnet-4-5",
    "input_tokens": 1234,
    "output_tokens": 567,
    "cost_usd": 0.012,
    "agent_id": "researcher",
    "conversation_id": "conv_abc",
})
```

## Configuration

| Argument | Default | Description |
|---|---|---|
| `api_key` | — | Required. ACR API key. |
| `project` | — | Required. Project slug. |
| `base_url` | `https://api.agentcostradar.com/v1` | Override for self-hosted. |

## Flushing on exit

Events flush automatically every 5 seconds or per 100 events. To force a flush before process exit:

```python
import atexit
atexit.register(acr.flush)
```

## How it works under the hood

- **Buffered & batched** — events accumulate in memory; ship every 5 s or per 100 events.
- **Non-blocking** — instrumentation runs after your LLM call returns. Network failures never break your app.
- **Drop on overflow** — if buffer exceeds 10K events (server unreachable), oldest are dropped with a warning.

See [cost attribution](/concepts/cost-attribution/) for the data model, or [API reference](/api-reference/) for the on-the-wire schema.

## Troubleshooting

**Calls aren't showing up in the dashboard.** Check that you called `acr.init()` before `acr.instrument()`. If you're in a short-lived script, call `acr.flush()` before exit.

**`ImportError: anthropic`.** Install the extra: `pip install 'agent-cost-radar[anthropic]'`.

**HTTP 401.** API key prefix mismatch — make sure you're using `acr_live_` in production and `acr_test_` only against the sandbox.

More in [FAQ](/faq/).
