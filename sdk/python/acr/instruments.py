"""Auto-instrumentation wrappers for popular LLM SDKs.

Currently supports:
  * anthropic.Anthropic  -> wraps `.messages.create()`
  * openai.OpenAI        -> wraps `.chat.completions.create()`

Usage:
    from anthropic import Anthropic
    import acr
    acr.init(api_key="acr_...", project="my-app")
    client = acr.instrument(Anthropic())
    # All client.messages.create(...) calls auto-tracked.
"""

from __future__ import annotations

import time
from typing import Any

from acr.client import ACRClient

# Anthropic price table (USD per 1M tokens) — minimal subset, expand in Week 2.
# Source: https://www.anthropic.com/pricing
_ANTHROPIC_PRICES: dict[str, dict[str, float]] = {
    "claude-opus-4-7": {"input": 15.0, "output": 75.0},
    "claude-opus-4-1": {"input": 15.0, "output": 75.0},
    "claude-sonnet-4-5": {"input": 3.0, "output": 15.0},
    "claude-sonnet-4-1": {"input": 3.0, "output": 15.0},
    "claude-haiku-4-5": {"input": 1.0, "output": 5.0},
    "claude-3-5-sonnet": {"input": 3.0, "output": 15.0},
    "claude-3-5-haiku": {"input": 0.80, "output": 4.0},
    "claude-3-opus": {"input": 15.0, "output": 75.0},
    "claude-3-haiku": {"input": 0.25, "output": 1.25},
}

# OpenAI minimal price table — expand in Week 2.
_OPENAI_PRICES: dict[str, dict[str, float]] = {
    "gpt-4o": {"input": 2.50, "output": 10.0},
    "gpt-4o-mini": {"input": 0.15, "output": 0.60},
    "gpt-4-turbo": {"input": 10.0, "output": 30.0},
    "gpt-3.5-turbo": {"input": 0.50, "output": 1.50},
}


def _estimate_cost(model: str, input_tokens: int, output_tokens: int) -> float:
    """Estimate USD cost from a model name and token counts.

    Falls back to 0.0 for unknown models — Week 2 will add a remote price table.
    """
    table = _ANTHROPIC_PRICES if model.startswith("claude") else _OPENAI_PRICES
    prices = table.get(model)
    if prices is None:
        # Try fuzzy match on model family prefix.
        for known_model, p in table.items():
            if model.startswith(known_model):
                prices = p
                break
    if prices is None:
        return 0.0
    return round(
        (input_tokens * prices["input"] + output_tokens * prices["output"]) / 1_000_000,
        6,
    )


def _track_anthropic_response(
    client: ACRClient,
    model: str,
    response: Any,
    latency_ms: int,
    agent_id: str | None = None,
) -> None:
    """Extract token usage from an Anthropic response and track it."""
    usage = getattr(response, "usage", None)
    if usage is None:
        return
    input_tokens = getattr(usage, "input_tokens", 0)
    output_tokens = getattr(usage, "output_tokens", 0)
    cache_read = getattr(usage, "cache_read_input_tokens", 0) or 0
    cache_write = getattr(usage, "cache_creation_input_tokens", 0) or 0

    event: dict[str, Any] = {
        "model": model,
        "provider": "anthropic",
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cost_usd": _estimate_cost(model, input_tokens, output_tokens),
        "latency_ms": latency_ms,
    }
    if cache_read:
        event["cache_read_tokens"] = cache_read
    if cache_write:
        event["cache_write_tokens"] = cache_write
    if agent_id:
        event["agent_id"] = agent_id

    client.track(event)


def _track_openai_response(
    client: ACRClient,
    model: str,
    response: Any,
    latency_ms: int,
    agent_id: str | None = None,
) -> None:
    """Extract token usage from an OpenAI response and track it."""
    usage = getattr(response, "usage", None)
    if usage is None:
        return
    input_tokens = getattr(usage, "prompt_tokens", 0)
    output_tokens = getattr(usage, "completion_tokens", 0)

    event: dict[str, Any] = {
        "model": model,
        "provider": "openai",
        "input_tokens": input_tokens,
        "output_tokens": output_tokens,
        "cost_usd": _estimate_cost(model, input_tokens, output_tokens),
        "latency_ms": latency_ms,
    }
    if agent_id:
        event["agent_id"] = agent_id

    client.track(event)


def instrument(llm_client: Any, agent_id: str | None = None) -> Any:
    """Wrap an LLM SDK client so that every request is auto-tracked.

    Detects the client type (anthropic / openai) and patches the appropriate
    method. Returns the same client object (mutated) for ergonomic chaining.

    Requires acr.init() to have been called first.
    """
    # Lazy import to avoid circular dependency.
    import acr

    if acr._client is None:
        raise RuntimeError("acr.init() must be called before instrument()")
    tracker = acr._client

    cls_name = type(llm_client).__name__

    if cls_name in ("Anthropic", "AsyncAnthropic"):
        _wrap_anthropic(llm_client, tracker, agent_id)
        return llm_client

    if cls_name in ("OpenAI", "AsyncOpenAI"):
        _wrap_openai(llm_client, tracker, agent_id)
        return llm_client

    raise TypeError(
        f"Don't know how to instrument {cls_name!r}. "
        "Supported: Anthropic, AsyncAnthropic, OpenAI, AsyncOpenAI."
    )


def _wrap_anthropic(client: Any, tracker: ACRClient, agent_id: str | None) -> None:
    messages = client.messages
    original_create = messages.create

    def wrapped_create(*args: Any, **kwargs: Any) -> Any:
        model = kwargs.get("model") or (args[0] if args else "unknown")
        start = time.perf_counter()
        response = original_create(*args, **kwargs)
        latency_ms = int((time.perf_counter() - start) * 1000)
        try:
            _track_anthropic_response(tracker, model, response, latency_ms, agent_id)
        except Exception:  # noqa: BLE001 — never break the host call
            pass
        return response

    messages.create = wrapped_create  # type: ignore[method-assign]


def _wrap_openai(client: Any, tracker: ACRClient, agent_id: str | None) -> None:
    completions = client.chat.completions
    original_create = completions.create

    def wrapped_create(*args: Any, **kwargs: Any) -> Any:
        model = kwargs.get("model") or (args[0] if args else "unknown")
        start = time.perf_counter()
        response = original_create(*args, **kwargs)
        latency_ms = int((time.perf_counter() - start) * 1000)
        try:
            _track_openai_response(tracker, model, response, latency_ms, agent_id)
        except Exception:  # noqa: BLE001
            pass
        return response

    completions.create = wrapped_create  # type: ignore[method-assign]
