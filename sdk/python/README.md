# Agent Cost Radar — Python SDK

Track LLM usage and cost across agents, projects, and providers in 3 lines of code.

```bash
pip install agent-cost-radar
```

## Quick start

```python
import acr
from anthropic import Anthropic

acr.init(api_key="acr_live_...", project="my-app")

client = acr.instrument(Anthropic())

# Every messages.create() call is auto-tracked.
client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
)
```

That's it. Every call ships an event to ACR with model, tokens, cost, and latency.

## OpenAI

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

## Manual tracking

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

## Tagging by agent

If you run a multi-agent system, tag each instrumented client with its role:

```python
researcher = acr.instrument(Anthropic(), agent_id="researcher")
writer     = acr.instrument(Anthropic(), agent_id="writer")
critic     = acr.instrument(Anthropic(), agent_id="critic")
```

ACR will break down cost by `agent_id` so you see exactly who's burning budget.

## How it works

* **Buffered & batched** — events accumulate in memory and ship every 5 s or per 100 events, whichever comes first.
* **Non-blocking** — instrumentation runs after your LLM call returns. Network failures never break your app.
* **Zero runtime deps** — uses stdlib `urllib`. The `anthropic` / `openai` extras are optional.

## Configuration

| Argument | Default | Description |
|---|---|---|
| `api_key` | — | Required. ACR API key (`acr_live_...` or `acr_test_...`). |
| `project` | — | Required. Project slug. |
| `base_url` | `https://api.agentcostradar.com/v1` | Override for self-hosted. |

## Flushing

Events flush automatically. To force a flush (e.g. before process exit):

```python
import atexit
atexit.register(acr.flush)
```

## License

MIT — see [../LICENSE](../LICENSE).

## Status

Alpha. API surface stable; on-the-wire schema may evolve before v1.0.

## Links

* Source: https://github.com/hhcreativelab-lang/agent-cost-radar
* API spec: [../API.md](../API.md)
