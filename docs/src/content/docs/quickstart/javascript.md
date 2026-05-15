---
title: JavaScript quickstart
description: Track LLM cost from Node.js or any JS runtime in under 3 minutes. TypeScript-first.
---

Get from zero to a tracked LLM call in under 3 minutes. Works in Node 18+, Bun, Deno, and any runtime with `fetch`.

## 1. Install

```bash
npm install @aimayak/acr-sdk
```

The SDK has no required runtime dependencies (uses built-in `fetch`). The provider SDKs are optional peer dependencies.

```bash
npm install @anthropic-ai/sdk        # if you use Anthropic
npm install openai                   # if you use OpenAI
```

## 2. Get an API key

Sign up at the dashboard and create a project. You'll get an `acr_live_...` key (or `acr_test_...` for a sandbox).

## 3. Initialize + instrument

```typescript
import { ACR } from '@aimayak/acr-sdk';
import Anthropic from '@anthropic-ai/sdk';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
const anthropic = acr.instrument(new Anthropic());

// Every messages.create() call is auto-tracked.
const response = await anthropic.messages.create({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});
```

That's it. Every call ships an event with `model`, `input_tokens`, `output_tokens`, `cost_usd`, `latency_ms`.

## 4. Tag by agent (multi-agent systems)

```typescript
const researcher = acr.instrument(new Anthropic(), { agentId: 'researcher' });
const writer     = acr.instrument(new Anthropic(), { agentId: 'writer' });
const critic     = acr.instrument(new Anthropic(), { agentId: 'critic' });
```

The dashboard then breaks down spend by agent.

## 5. OpenAI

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

## 6. Manual tracking (custom providers)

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

## Configuration

| Option | Default | Description |
|---|---|---|
| `apiKey` | — | Required. ACR API key. |
| `project` | — | Required. Project slug. |
| `baseUrl` | `https://api.agentcostradar.com/v1` | Override for self-hosted. |
| `flushIntervalMs` | `5000` | Periodic flush interval. |
| `batchSize` | `100` | Auto-flush threshold (events). |

## Flushing on exit

Events flush automatically every 5 seconds or per 100 events. To force a flush before process exit:

```typescript
process.on('beforeExit', async () => {
  await acr.flush();
});
```

In serverless (Lambda, Workers, Vercel functions):

```typescript
// at the end of your handler
await acr.flush();
```

## TypeScript

The SDK ships with full type definitions. `instrument()` returns the wrapped client with original types preserved — your IntelliSense keeps working.

## How it works under the hood

- **Buffered & batched** — events accumulate in memory; ship every 5 s or per 100 events.
- **Non-blocking** — instrumentation runs after your LLM call returns. Network failures never break your app.
- **Drop on overflow** — if buffer exceeds 10K events (server unreachable), oldest are dropped with a warning.

See [cost attribution](/concepts/cost-attribution/) for the data model, or [API reference](/api-reference/) for the on-the-wire schema.

## Troubleshooting

**Calls aren't showing up.** Make sure you constructed the `ACR` instance before calling `instrument()`. In short-lived scripts, `await acr.flush()` before exit.

**HTTP 401.** API key prefix mismatch — `acr_live_` for production, `acr_test_` for sandbox only.

**TypeScript: cannot find module `@anthropic-ai/sdk`.** Install the peer dependency.

More in [FAQ](/faq/).
