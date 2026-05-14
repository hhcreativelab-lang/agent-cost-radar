/**
 * Agent Cost Radar — JavaScript / TypeScript SDK.
 *
 * Quick start:
 *   import { ACR } from '@aimayak/acr-sdk';
 *   import Anthropic from '@anthropic-ai/sdk';
 *
 *   const acr = new ACR({ apiKey: 'acr_live_...', project: 'my-app' });
 *   const anthropic = acr.instrument(new Anthropic());
 *
 *   await anthropic.messages.create({ model: 'claude-sonnet-4-5', ... });
 *   // -> auto-tracked
 */

import { ACRClient } from './client.js';
import { instrument as _instrument, estimateCost } from './instruments.js';
import type { InstrumentOptions } from './instruments.js';
import type {
  ACRClientOptions,
  ACREvent,
  ACRStats,
} from './types.js';

/**
 * High-level facade combining client + instrument helpers.
 *
 * Most users will use this. For finer control, import ACRClient directly.
 */
export class ACR {
  readonly client: ACRClient;

  constructor(options: ACRClientOptions) {
    this.client = new ACRClient(options);
  }

  /** Wrap an LLM SDK client so every request is auto-tracked. */
  instrument<T extends object>(llmClient: T, options: InstrumentOptions = {}): T {
    return _instrument(llmClient, this.client, options);
  }

  /** Manually track a usage event. */
  track(event: ACREvent): void {
    this.client.track(event);
  }

  /** Force-flush buffered events. */
  flush(): Promise<number> {
    return this.client.flush();
  }

  /** Counters for tests / debugging. */
  stats(): ACRStats {
    return this.client.stats();
  }
}

// Public exports.
export { ACRClient } from './client.js';
export { estimateCost } from './instruments.js';
export type {
  ACRClientOptions,
  ACREvent,
  ACRStats,
} from './types.js';
export type { InstrumentOptions } from './instruments.js';
