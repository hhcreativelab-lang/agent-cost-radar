/**
 * Shared types for the ACR SDK.
 */

export interface ACREvent {
  /** ISO 8601 timestamp. Auto-set by client if missing. */
  ts?: string;
  /** Project slug. Auto-set by client if missing. */
  project?: string;
  /** Model name (e.g. "claude-sonnet-4-5"). */
  model: string;
  /** Prompt tokens. */
  input_tokens: number;
  /** Completion tokens. */
  output_tokens: number;
  /** Computed cost in USD. */
  cost_usd?: number;
  /** Round-trip latency, ms. */
  latency_ms?: number;
  /** Optional agent role identifier. */
  agent_id?: string;
  /** Logical conversation grouping. */
  conversation_id?: string;
  /** Anthropic cache read tokens. */
  cache_read_tokens?: number;
  /** Anthropic cache write tokens. */
  cache_write_tokens?: number;
  /** "anthropic" | "openai" | custom. */
  provider?: string;
  /** User-defined tags. */
  metadata?: Record<string, unknown>;
}

export interface ACRClientOptions {
  /** Required. ACR API key (acr_live_... or acr_test_...). */
  apiKey: string;
  /** Required. Project slug. */
  project: string;
  /** Override base URL (default: https://api.agentcostradar.com/v1). */
  baseUrl?: string;
  /** Periodic flush interval in ms (default: 5000). */
  flushIntervalMs?: number;
  /** Auto-flush when buffer reaches this size (default: 100). */
  batchSize?: number;
}

export interface ACRStats {
  buffered: number;
  sent: number;
  dropped: number;
}
