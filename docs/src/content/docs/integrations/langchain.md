---
title: LangChain
description: Wrap your LangChain runs with ACR cost tracking. Works with LangChain Python and JavaScript.
---

ACR provides a callback handler for LangChain that captures every LLM call inside a chain or agent run. You don't have to wrap individual provider clients — drop the handler into your `RunnableConfig` and every model invocation in the chain is tracked.

## Python

### Install

```bash
pip install agent-cost-radar langchain langchain-anthropic
```

### Use the callback handler

```python
import acr
from acr.integrations.langchain import ACRCallbackHandler
from langchain_anthropic import ChatAnthropic
from langchain_core.prompts import ChatPromptTemplate

acr.init(api_key="acr_live_...", project="my-app")

handler = ACRCallbackHandler(agent_id="researcher")

llm = ChatAnthropic(model="claude-sonnet-4-5")
prompt = ChatPromptTemplate.from_messages([("user", "{input}")])
chain = prompt | llm

result = chain.invoke(
    {"input": "Hello"},
    config={"callbacks": [handler]},
)
```

Every LLM call inside the chain is tracked. If the chain calls multiple models (router pattern, agent loop, etc.), each call is one event with the right `model` and tokens.

### Use with multiple agents

If you build a multi-agent system with LangGraph or similar, attach a different handler per agent so each call is tagged correctly:

```python
researcher_handler = ACRCallbackHandler(agent_id="researcher")
writer_handler     = ACRCallbackHandler(agent_id="writer")
critic_handler     = ACRCallbackHandler(agent_id="critic")
```

### Conversation grouping across a chain

Pass `conversation_id` to the handler:

```python
handler = ACRCallbackHandler(
    agent_id="researcher",
    conversation_id="conv_abc",
)
```

All events from this handler will share the same `conversation_id`, so the dashboard can show "this whole chain run cost $X across 4 calls".

## JavaScript / TypeScript

### Install

```bash
npm install @aimayak/acr-sdk @langchain/core @langchain/anthropic
```

### Use the callback handler

```typescript
import { ACR } from '@aimayak/acr-sdk';
import { ACRCallbackHandler } from '@aimayak/acr-sdk/langchain';
import { ChatAnthropic } from '@langchain/anthropic';
import { ChatPromptTemplate } from '@langchain/core/prompts';

const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
const handler = new ACRCallbackHandler(acr, { agentId: 'researcher' });

const llm = new ChatAnthropic({ model: 'claude-sonnet-4-5' });
const prompt = ChatPromptTemplate.fromMessages([['user', '{input}']]);
const chain = prompt.pipe(llm);

const result = await chain.invoke(
  { input: 'Hello' },
  { callbacks: [handler] },
);
```

## What the handler captures

| Event | Captured |
|---|---|
| `model` | from the LLM instance (Claude, GPT, etc.) |
| `input_tokens` / `output_tokens` | from the LLM response |
| `cost_usd` | computed from the price table |
| `latency_ms` | from chain start to LLM response |
| `agent_id` | from handler config |
| `conversation_id` | from handler config |
| `cache_read_tokens` / `cache_write_tokens` | when the underlying model returns them (Anthropic prompt caching) |

## Tools and retrieval

LangChain tool calls and retrieval steps don't generate ACR events on their own (they're not LLM calls). But the LLM step that decides which tool to call IS tracked, so you see the cost of the orchestration.

If you want to track retrieval cost (e.g. embeddings for vector search), instrument the embedding model separately:

```python
from langchain_openai import OpenAIEmbeddings

embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
# Use ACR's track() with the embedding model name
```

## Self-hosted

The handler reads the same config as `acr.init()`. Override `base_url` to send events to your self-hosted endpoint.

## Troubleshooting

**No events show up.** Check that you passed the handler in `config={"callbacks": [handler]}`. The handler doesn't auto-register globally.

**Wrong model name.** LangChain wraps the model in a chain runnable. Make sure the underlying chat model has a recognizable model identifier.

**Multiple chains, same agent_id.** That's fine — events still split by `conversation_id`.

## Next

- [Anthropic integration](/integrations/anthropic/)
- [OpenAI integration](/integrations/openai/)
- [Cost attribution concepts](/concepts/cost-attribution/)
