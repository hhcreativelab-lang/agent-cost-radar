---
title: OpenAI
description: Auto-instrumentation for the official OpenAI SDK in Python and JavaScript. Tracks chat completions, responses API, and the assistants API.
---

ACR ships first-class auto-instrumentation for the OpenAI SDK. One call to `instrument()` and every chat completion is tracked.

## Python

### Install

```bash
pip install 'agent-cost-radar[openai]'
```

### Wrap the client

```python
import acr
from openai import OpenAI

acr.init(api_key="acr_live_...", project="my-app")

client = acr.instrument(OpenAI())

response = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello"}],
)
```

### Streaming

```python
stream = client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello"}],
    stream=True,
)
for chunk in stream:
    print(chunk.choices[0].delta.content or "", end="", flush=True)
# event ships after stream completes
```

### Async client

```python
from openai import AsyncOpenAI

client = acr.instrument(AsyncOpenAI())
response = await client.chat.completions.create(
    model="gpt-4o",
    messages=[{"role": "user", "content": "Hello"}],
)
```

### Responses API

The newer Responses API is also auto-tracked:

```python
response = client.responses.create(
    model="gpt-4o",
    input="Hello",
)
```

### Embeddings

```python
embeddings = client.embeddings.create(
    model="text-embedding-3-small",
    input="Hello",
)
```

Embeddings are tracked with `output_tokens=0` (embeddings have no completion tokens) and the appropriate price for the embedding model.

## JavaScript / TypeScript

### Install

```bash
npm install @aimayak/acr-sdk openai
```

### Wrap the client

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

### Streaming

```typescript
const stream = await openai.chat.completions.create({
  model: 'gpt-4o',
  messages: [{ role: 'user', content: 'Hello' }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? '');
}
```

## Tagging by agent

```python
researcher = acr.instrument(OpenAI(), agent_id="researcher")
writer     = acr.instrument(OpenAI(), agent_id="writer")
```

```typescript
const researcher = acr.instrument(new OpenAI(), { agentId: 'researcher' });
const writer     = acr.instrument(new OpenAI(), { agentId: 'writer' });
```

## Azure OpenAI

ACR works with the Azure variant of the SDK as well:

```python
from openai import AzureOpenAI

client = acr.instrument(AzureOpenAI(
    api_key="...",
    api_version="2024-02-15-preview",
    azure_endpoint="https://<your-resource>.openai.azure.com",
))
```

The event will set `provider="azure"` so you can filter by deployment in the dashboard.

## Supported models

All chat completion and responses-API models. Embeddings are tracked. We update the price table when public rates change.

If you use a fine-tuned or unrecognized model, the event still ships but `cost_usd` is `null` until you supply a price override.

## Troubleshooting

**Calls aren't tracked.** Use the wrapped client returned by `instrument()`, not a fresh `OpenAI()` instance.

**Embedding cost is zero.** Confirm you're using a recognized embedding model name (e.g. `text-embedding-3-small`). Custom embedding model names need a price override.

**Streaming event missing.** Wait for the stream to complete. If your process exits early, call `acr.flush()` first.

## Next

- [Anthropic integration](/integrations/anthropic/)
- [LangChain integration](/integrations/langchain/)
- [Cost attribution concepts](/concepts/cost-attribution/)
