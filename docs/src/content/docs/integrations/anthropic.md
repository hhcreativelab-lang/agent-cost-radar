---
title: Anthropic
description: Auto-instrumentation for the official Anthropic SDK in Python and JavaScript. Includes prompt cache token tracking.
---

ACR ships first-class auto-instrumentation for the official Anthropic SDK. One call to `instrument()` and every `messages.create()` is tracked — including prompt cache reads and writes.

## Python

### Install

```bash
pip install 'agent-cost-radar[anthropic]'
```

### Wrap the client

```python
import acr
from anthropic import Anthropic

acr.init(api_key="acr_live_...", project="my-app")

client = acr.instrument(Anthropic())

response = client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
)
```

### Streaming

Streaming responses are also tracked. The event is emitted when the stream completes:

```python
with client.messages.stream(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
# event ships here, with full token counts
```

### Async client

```python
from anthropic import AsyncAnthropic

client = acr.instrument(AsyncAnthropic())

response = await client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Hello"}],
)
```

### Prompt caching

When you use the prompt-caching feature (`cache_control` blocks), ACR automatically captures:

- `input_tokens` — total prompt tokens
- `cache_read_tokens` — cached portion (cheap)
- `cache_write_tokens` — cache write portion (premium)

This lets routing recommendations spot cache misses (premium write cost on every call → reorder prompt blocks).

```python
client.messages.create(
    model="claude-sonnet-4-5",
    max_tokens=1024,
    system=[
        {
            "type": "text",
            "text": "<long static system prompt>",
            "cache_control": {"type": "ephemeral"},
        },
    ],
    messages=[{"role": "user", "content": "Hello"}],
)
# event includes cache_read_tokens / cache_write_tokens
```

## JavaScript / TypeScript

### Install

```bash
npm install @aimayak/acr-sdk @anthropic-ai/sdk
```

### Wrap the client

```typescript
import { ACR } from '@aimayak/acr-sdk';
import Anthropic from '@anthropic-ai/sdk';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
const anthropic = acr.instrument(new Anthropic());

await anthropic.messages.create({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});
```

### Streaming

```typescript
const stream = await anthropic.messages.stream({
  model: 'claude-sonnet-4-5',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello' }],
});

for await (const event of stream) {
  if (event.type === 'content_block_delta') {
    process.stdout.write(event.delta.text ?? '');
  }
}
// event ships when stream completes
```

### Type safety

`instrument()` preserves the SDK's TypeScript types. Your IntelliSense, autocomplete, and type errors all keep working.

## Tagging by agent

Pass `agent_id` (Python) or `agentId` (JS) when wrapping:

```python
researcher = acr.instrument(Anthropic(), agent_id="researcher")
writer     = acr.instrument(Anthropic(), agent_id="writer")
```

```typescript
const researcher = acr.instrument(new Anthropic(), { agentId: 'researcher' });
const writer     = acr.instrument(new Anthropic(), { agentId: 'writer' });
```

## Conversation grouping

Pass `conversation_id` per call via header (picked up by the SDK):

```python
client.messages.create(
    model="claude-sonnet-4-5",
    messages=[...],
    extra_headers={"x-acr-conversation-id": "conv_abc"},
)
```

```typescript
await anthropic.messages.create({
  model: 'claude-sonnet-4-5',
  messages: [...],
  // @ts-ignore — custom header
  extraHeaders: { 'x-acr-conversation-id': 'conv_abc' },
});
```

## Supported models

All Claude models. The SDK reads the model name from your call and looks up the price in its built-in table. We update the price table when public rates change.

If you use a model the SDK doesn't recognize (e.g. a private preview), the event is still tracked but `cost_usd` is `null` until you supply a price override.

## Troubleshooting

**Calls aren't tracked.** Make sure you're using the wrapped client (`client = acr.instrument(Anthropic())`) — not a fresh `Anthropic()` instance.

**Cache tokens always zero.** You're not using `cache_control`. Add it to your system prompt blocks. See the provider docs for prompt caching.

**Streaming event missing.** The event ships after the stream completes. If your process exits before that, call `acr.flush()` first.

## Next

- [OpenAI integration](/integrations/openai/)
- [LangChain integration](/integrations/langchain/)
- [Cost attribution concepts](/concepts/cost-attribution/)
