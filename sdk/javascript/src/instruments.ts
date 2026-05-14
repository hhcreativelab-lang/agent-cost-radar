/**
 * Auto-instrumentation wrappers for popular LLM SDKs.
 *
 * Currently supports:
 *   - @anthropic-ai/sdk Anthropic   -> wraps `.messages.create()`
 *   - openai OpenAI                 -> wraps `.chat.completions.create()`
 */

import type { ACRClient } from './client.js';
import type { ACREvent } from './types.js';

// Anthropic price table (USD per 1M tokens) — minimal subset, expand in Week 2.
const ANTHROPIC_PRICES: Record<string, { input: number; output: number }> = {
  'claude-opus-4-7': { input: 15.0, output: 75.0 },
  'claude-opus-4-1': { input: 15.0, output: 75.0 },
  'claude-sonnet-4-5': { input: 3.0, output: 15.0 },
  'claude-sonnet-4-1': { input: 3.0, output: 15.0 },
  'claude-haiku-4-5': { input: 1.0, output: 5.0 },
  'claude-3-5-sonnet': { input: 3.0, output: 15.0 },
  'claude-3-5-haiku': { input: 0.8, output: 4.0 },
  'claude-3-opus': { input: 15.0, output: 75.0 },
  'claude-3-haiku': { input: 0.25, output: 1.25 },
};

const OPENAI_PRICES: Record<string, { input: number; output: number }> = {
  'gpt-4o': { input: 2.5, output: 10.0 },
  'gpt-4o-mini': { input: 0.15, output: 0.6 },
  'gpt-4-turbo': { input: 10.0, output: 30.0 },
  'gpt-3.5-turbo': { input: 0.5, output: 1.5 },
};

export function estimateCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const table = model.startsWith('claude') ? ANTHROPIC_PRICES : OPENAI_PRICES;
  let prices = table[model];
  if (!prices) {
    for (const [knownModel, p] of Object.entries(table)) {
      if (model.startsWith(knownModel)) {
        prices = p;
        break;
      }
    }
  }
  if (!prices) {
    return 0;
  }
  const cost =
    (inputTokens * prices.input + outputTokens * prices.output) / 1_000_000;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

export interface InstrumentOptions {
  agentId?: string;
}

/**
 * Wrap an LLM SDK client so every request is auto-tracked.
 *
 * Returns the same client object (mutated) for ergonomic chaining.
 */
export function instrument<T extends object>(
  client: T,
  tracker: ACRClient,
  options: InstrumentOptions = {},
): T {
  const ctorName = client.constructor.name;

  if (ctorName === 'Anthropic' || ctorName === 'AnthropicBedrock' || ctorName === 'AnthropicVertex') {
    wrapAnthropic(client as AnthropicLike, tracker, options);
    return client;
  }

  if (ctorName === 'OpenAI' || ctorName === 'AzureOpenAI') {
    wrapOpenAI(client as OpenAILike, tracker, options);
    return client;
  }

  throw new TypeError(
    `Don't know how to instrument ${ctorName}. ` +
      'Supported: Anthropic, OpenAI.',
  );
}

// -------------------------------------------------------- structural typing

interface AnthropicUsage {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

interface AnthropicResponse {
  usage?: AnthropicUsage;
}

interface AnthropicMessages {
  create: (params: { model: string; [k: string]: unknown }) => Promise<AnthropicResponse>;
}

interface AnthropicLike {
  messages: AnthropicMessages;
}

interface OpenAIUsage {
  prompt_tokens: number;
  completion_tokens: number;
}

interface OpenAIResponse {
  usage?: OpenAIUsage;
}

interface OpenAICompletions {
  create: (params: { model: string; [k: string]: unknown }) => Promise<OpenAIResponse>;
}

interface OpenAILike {
  chat: { completions: OpenAICompletions };
}

// --------------------------------------------------------------- Anthropic

function wrapAnthropic(
  client: AnthropicLike,
  tracker: ACRClient,
  { agentId }: InstrumentOptions,
): void {
  const messages = client.messages;
  const original = messages.create.bind(messages);

  messages.create = async (params) => {
    const start = performance.now();
    const response = await original(params);
    const latencyMs = Math.round(performance.now() - start);
    try {
      trackAnthropicResponse(tracker, params.model, response, latencyMs, agentId);
    } catch {
      // Never break the host call.
    }
    return response;
  };
}

function trackAnthropicResponse(
  tracker: ACRClient,
  model: string,
  response: AnthropicResponse,
  latencyMs: number,
  agentId: string | undefined,
): void {
  const usage = response.usage;
  if (!usage) return;
  const inputTokens = usage.input_tokens ?? 0;
  const outputTokens = usage.output_tokens ?? 0;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;

  const event: ACREvent = {
    model,
    provider: 'anthropic',
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    cost_usd: estimateCost(model, inputTokens, outputTokens),
    latency_ms: latencyMs,
  };
  if (cacheRead) event.cache_read_tokens = cacheRead;
  if (cacheWrite) event.cache_write_tokens = cacheWrite;
  if (agentId) event.agent_id = agentId;

  tracker.track(event);
}

// ----------------------------------------------------------------- OpenAI

function wrapOpenAI(
  client: OpenAILike,
  tracker: ACRClient,
  { agentId }: InstrumentOptions,
): void {
  const completions = client.chat.completions;
  const original = completions.create.bind(completions);

  completions.create = async (params) => {
    const start = performance.now();
    const response = await original(params);
    const latencyMs = Math.round(performance.now() - start);
    try {
      trackOpenAIResponse(tracker, params.model, response, latencyMs, agentId);
    } catch {
      // Never break the host call.
    }
    return response;
  };
}

function trackOpenAIResponse(
  tracker: ACRClient,
  model: string,
  response: OpenAIResponse,
  latencyMs: number,
  agentId: string | undefined,
): void {
  const usage = response.usage;
  if (!usage) return;
  const inputTokens = usage.prompt_tokens ?? 0;
  const outputTokens = usage.completion_tokens ?? 0;

  const event: ACREvent = {
    model,
    provider: 'openai',
    input_tokens: inputTokens,
    output_tokens: outputTokens,
    cost_usd: estimateCost(model, inputTokens, outputTokens),
    latency_ms: latencyMs,
  };
  if (agentId) event.agent_id = agentId;

  tracker.track(event);
}
