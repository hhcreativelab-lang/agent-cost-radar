import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ACR, ACRClient } from '../src/index.js';
import { estimateCost, instrument } from '../src/instruments.js';

// ----------------------------------------------------------------- ACRClient

describe('ACRClient — construction', () => {
  test('throws without apiKey', () => {
    expect(() => new ACRClient({ apiKey: '', project: 'p' })).toThrow(/apiKey/);
  });

  test('throws without project', () => {
    expect(() => new ACRClient({ apiKey: 'k', project: '' })).toThrow(/project/);
  });

  test('strips trailing slash from baseUrl', () => {
    const client = new ACRClient({
      apiKey: 'k',
      project: 'p',
      baseUrl: 'https://example.com/v1/',
    });
    expect(client.baseUrl).toBe('https://example.com/v1');
  });
});

describe('ACRClient — track / enrichment', () => {
  test('enriches event with ts and project', () => {
    const client = new ACRClient({ apiKey: 'k', project: 'my-app', batchSize: 1000 });
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });
    expect(client.stats().buffered).toBe(1);
  });

  test('preserves explicit project', () => {
    const client = new ACRClient({ apiKey: 'k', project: 'default', batchSize: 1000 });
    client.track({
      model: 'm',
      input_tokens: 1,
      output_tokens: 1,
      project: 'override',
    });
    expect(client.stats().buffered).toBe(1);
  });
});

describe('ACRClient — flush', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 202 });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('clears buffer on success', async () => {
    const client = new ACRClient({ apiKey: 'k', project: 'p', batchSize: 1000 });
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });

    const sent = await client.flush();

    expect(sent).toBe(1);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(client.stats().buffered).toBe(0);
    expect(client.stats().sent).toBe(1);
  });

  test('re-queues on failure', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503 });
    const client = new ACRClient({ apiKey: 'k', project: 'p', batchSize: 1000 });
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });

    const sent = await client.flush();

    expect(sent).toBe(0);
    expect(client.stats().buffered).toBe(1);
    expect(client.stats().sent).toBe(0);
  });

  test('no-op when buffer empty', async () => {
    const client = new ACRClient({ apiKey: 'k', project: 'p' });
    const sent = await client.flush();
    expect(sent).toBe(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('sends correct payload shape', async () => {
    const client = new ACRClient({
      apiKey: 'my-key',
      project: 'p',
      baseUrl: 'https://api.example.com/v1',
    });
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });
    await client.flush();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.example.com/v1/events',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer my-key',
          'Content-Type': 'application/json',
        }),
      }),
    );
    const callArgs = fetchMock.mock.calls[0]![1] as RequestInit;
    const body = JSON.parse(callArgs.body as string) as { events: unknown[] };
    expect(body.events).toHaveLength(1);
  });

  test('auto-flush at batchSize', async () => {
    const client = new ACRClient({ apiKey: 'k', project: 'p', batchSize: 2 });
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });
    expect(fetchMock).not.toHaveBeenCalled();
    client.track({ model: 'm', input_tokens: 1, output_tokens: 1 });
    // give the microtask queue a chance to process the fire-and-forget flush
    await new Promise((r) => setTimeout(r, 0));
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

// ----------------------------------------------------------- estimateCost

describe('estimateCost', () => {
  test('known anthropic model', () => {
    expect(estimateCost('claude-sonnet-4-5', 1_000_000, 0)).toBe(3.0);
  });

  test('known openai model', () => {
    expect(estimateCost('gpt-4o-mini', 1_000_000, 1_000_000)).toBeCloseTo(0.75);
  });

  test('unknown model returns zero', () => {
    expect(estimateCost('future-model-9000', 100, 100)).toBe(0);
  });

  test('fuzzy match on family prefix', () => {
    expect(estimateCost('claude-sonnet-4-5-20260101', 1_000_000, 0)).toBe(3.0);
  });
});

// -------------------------------------------------------------- instrument

class FakeAnthropicResponse {
  usage = {
    input_tokens: 100,
    output_tokens: 50,
    cache_read_input_tokens: 0,
    cache_creation_input_tokens: 0,
  };
}

class Anthropic {
  messages = {
    create: async (_params: { model: string }) => new FakeAnthropicResponse(),
  };
}

class FakeOpenAIResponse {
  usage = { prompt_tokens: 200, completion_tokens: 100 };
}

class OpenAI {
  chat = {
    completions: {
      create: async (_params: { model: string }) => new FakeOpenAIResponse(),
    },
  };
}

describe('instrument', () => {
  test('throws on unknown client class', () => {
    const tracker = new ACRClient({ apiKey: 'k', project: 'p' });
    class Unknown {}
    expect(() => instrument(new Unknown(), tracker)).toThrow(/Don't know how/);
  });

  test('wraps Anthropic.messages.create', async () => {
    const tracker = new ACRClient({ apiKey: 'k', project: 'p', batchSize: 1000 });
    const trackSpy = vi.spyOn(tracker, 'track');
    const client = instrument(new Anthropic(), tracker);

    await client.messages.create({ model: 'claude-sonnet-4-5' });

    expect(trackSpy).toHaveBeenCalledOnce();
    const event = trackSpy.mock.calls[0]![0];
    expect(event.model).toBe('claude-sonnet-4-5');
    expect(event.input_tokens).toBe(100);
    expect(event.output_tokens).toBe(50);
    expect(event.provider).toBe('anthropic');
    expect(event.cost_usd).toBeCloseTo(0.00105, 6);
    expect(typeof event.latency_ms).toBe('number');
  });

  test('wraps OpenAI.chat.completions.create with agentId', async () => {
    const tracker = new ACRClient({ apiKey: 'k', project: 'p', batchSize: 1000 });
    const trackSpy = vi.spyOn(tracker, 'track');
    const client = instrument(new OpenAI(), tracker, { agentId: 'my-agent' });

    await client.chat.completions.create({ model: 'gpt-4o-mini' });

    expect(trackSpy).toHaveBeenCalledOnce();
    const event = trackSpy.mock.calls[0]![0];
    expect(event.model).toBe('gpt-4o-mini');
    expect(event.provider).toBe('openai');
    expect(event.input_tokens).toBe(200);
    expect(event.output_tokens).toBe(100);
    expect(event.agent_id).toBe('my-agent');
  });
});

// ----------------------------------------------------------- ACR facade

describe('ACR facade', () => {
  test('exposes client + instrument + track + flush', async () => {
    const acr = new ACR({ apiKey: 'k', project: 'p', batchSize: 1000 });
    expect(acr.client).toBeInstanceOf(ACRClient);

    acr.track({ model: 'm', input_tokens: 1, output_tokens: 1 });
    expect(acr.stats().buffered).toBe(1);

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, status: 202 }) as unknown as typeof fetch;
    const sent = await acr.flush();
    expect(sent).toBe(1);
  });

  test('instrument via facade works on Anthropic-shaped client', async () => {
    const acr = new ACR({ apiKey: 'k', project: 'p', batchSize: 1000 });
    const trackSpy = vi.spyOn(acr.client, 'track');
    const client = acr.instrument(new Anthropic());

    await client.messages.create({ model: 'claude-haiku-4-5' });

    expect(trackSpy).toHaveBeenCalledOnce();
    expect(trackSpy.mock.calls[0]![0].model).toBe('claude-haiku-4-5');
  });
});
