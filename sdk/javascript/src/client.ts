/**
 * ACRClient — buffered, batched event ingestion to the ACR API.
 *
 * Designed to never block the host process: instrumentation runs after
 * the user's LLM call returns, network failures are logged and dropped.
 */

import type { ACRClientOptions, ACREvent, ACRStats } from './types.js';

const DEFAULT_BASE_URL = 'https://api.agentcostradar.com/v1';
const DEFAULT_FLUSH_INTERVAL_MS = 5000;
const DEFAULT_BATCH_SIZE = 100;
const MAX_BUFFER = 10_000;

export class ACRClient {
  readonly apiKey: string;
  readonly project: string;
  readonly baseUrl: string;
  readonly flushIntervalMs: number;
  readonly batchSize: number;

  private buffer: ACREvent[] = [];
  private sent = 0;
  private dropped = 0;

  constructor(options: ACRClientOptions) {
    if (!options.apiKey) {
      throw new Error('apiKey is required');
    }
    if (!options.project) {
      throw new Error('project is required');
    }
    this.apiKey = options.apiKey;
    this.project = options.project;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.flushIntervalMs = options.flushIntervalMs ?? DEFAULT_FLUSH_INTERVAL_MS;
    this.batchSize = options.batchSize ?? DEFAULT_BATCH_SIZE;
  }

  /**
   * Add an event to the buffer.
   *
   * Auto-fills `ts` and `project` if missing. Auto-flushes when the
   * buffer reaches `batchSize`.
   */
  track(event: ACREvent): void {
    const enriched: ACREvent = {
      ts: event.ts ?? new Date().toISOString(),
      project: event.project ?? this.project,
      ...event,
    };
    if (this.buffer.length >= MAX_BUFFER) {
      this.dropped += 1;
      // eslint-disable-next-line no-console
      console.warn(`[acr] buffer overflow (>${MAX_BUFFER}) — dropping oldest`);
      this.buffer.shift();
    }
    this.buffer.push(enriched);

    if (this.buffer.length >= this.batchSize) {
      // Fire-and-forget — never block the caller.
      void this.flush();
    }
  }

  /**
   * Send all buffered events to the API.
   *
   * Returns the number of events accepted by the server. On failure,
   * events are re-queued (capped at MAX_BUFFER).
   */
  async flush(): Promise<number> {
    if (this.buffer.length === 0) {
      return 0;
    }
    const batch = this.buffer;
    this.buffer = [];

    try {
      await this.postBatch(batch);
      this.sent += batch.length;
      return batch.length;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn(`[acr] flush failed: ${String(err)} — re-queuing ${batch.length} events`);
      this.buffer = [...batch, ...this.buffer].slice(-MAX_BUFFER);
      return 0;
    }
  }

  private async postBatch(batch: ACREvent[]): Promise<void> {
    const url = `${this.baseUrl}/events`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        'User-Agent': 'acr-js/0.1.0',
      },
      body: JSON.stringify({ events: batch }),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  }

  /** Return basic instrumentation counters (for tests / debugging). */
  stats(): ACRStats {
    return {
      buffered: this.buffer.length,
      sent: this.sent,
      dropped: this.dropped,
    };
  }
}
