# Agent Cost Radar — JavaScript / TypeScript SDK

Track LLM usage and cost across agents, projects, and providers in 3 lines of code.

```bash
npm install @aimayak/acr-sdk
```

## Quick start

```typescript
import { ACR } from '@aimayak/acr-sdk';
import Anthropic from '@anthropic-ai/sdk';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
const anthropic = acr.instrument(new Anthropic());

// Every messages.create() call is auto-tracked.
await anthropic.messages.create({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});
```

That's it. Every call ships an event to ACR with model, tokens, cost, and latency.

## OpenAI

```typescript
import { ACR } from '@aimayak/acr-sdk';
import OpenAI from 'openai';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
const openai = acr.instrument(new OpenAI());

await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Hello' }],
});
```

## Manual tracking

If you're using a custom provider or want explicit control:

```typescript
import { ACR } from '@aimayak/acr-sdk';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });

acr.track({
  model: 'claude-sonnet-4-5',
  input_tokens: 1234,
  output_tokens: 567,
  cost_usd: 0.012,
  agent_id: 'researcher',
  conversation_id: 'conv_abc',
});
```

## Tagging by agent

If you run a multi-agent system, tag each instrumented client with its role:

```typescript
const researcher = acr.instrument(new Anthropic(), { agentId: 'researcher' });
const writer     = acr.instrument(new Anthropic(), { agentId: 'writer' });
const critic     = acr.instrument(new Anthropic(), { agentId: 'critic' });
```

ACR will break down cost by `agentId` so you see exactly who's burning budget.

## How it works

* **Buffered & batched** — events accumulate in memory and ship every 5 s or per 100 events, whichever comes first.
* **Non-blocking** — instrumentation runs after your LLM call returns. Network failures never break your app.
* **Zero runtime deps** — uses the built-in `fetch`. The Anthropic / OpenAI SDKs are optional peer deps.

## Configuration

| Option | Default | Description |
|---|---|---|
| `apiKey` | — | Required. ACR API key (`acr_live_...` or `acr_test_...`). |
| `project` | — | Required. Project slug. |
| `baseUrl` | `https://api.agentcostradar.com/v1` | Override for self-hosted. |
| `flushIntervalMs` | `5000` | Periodic flush interval. |
| `batchSize` | `100` | Auto-flush threshold. |

## Flushing on exit

```typescript
process.on('beforeExit', async () => {
  await acr.flush();
});
```

## License

MIT — see [../LICENSE](../LICENSE).

## Status

Alpha. API surface stable; on-the-wire schema may evolve before v1.0.

## Links

* Source: https://github.com/hhcreativelab-lang/agent-cost-radar
* API spec: [../API.md](../API.md)
