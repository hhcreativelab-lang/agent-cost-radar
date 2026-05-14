"""
Agent Cost Radar — Python SDK

Track LLM usage and cost across agents, projects, and providers.

Quick start:

    import acr

    acr.init(api_key="acr_live_...", project="my-app")

    # Now any anthropic.messages.create() call is auto-tracked.
    from anthropic import Anthropic
    client = acr.instrument(Anthropic())
    client.messages.create(model="claude-sonnet-4-5", ...)

Or manual tracking:

    acr.track({
        "model": "claude-sonnet-4-5",
        "input_tokens": 1234,
        "output_tokens": 567,
        "cost_usd": 0.012,
    })
"""

from acr.client import ACRClient
from acr.instruments import instrument

__version__ = "0.1.0"

# Module-level singleton client (set by init()).
_client: ACRClient | None = None


def init(api_key: str, project: str, base_url: str | None = None) -> ACRClient:
    """Initialize the global ACR client.

    Args:
        api_key: Your ACR API key (prefix `acr_live_` or `acr_test_`).
        project: Project slug to attribute events to.
        base_url: Override API endpoint (defaults to https://api.agentcostradar.com/v1).

    Returns:
        The initialized ACRClient.
    """
    global _client
    _client = ACRClient(api_key=api_key, project=project, base_url=base_url)
    return _client


def track(event: dict) -> None:
    """Manually track a usage event.

    Requires init() to have been called first.
    """
    if _client is None:
        raise RuntimeError("acr.init() must be called before track()")
    _client.track(event)


def flush() -> None:
    """Flush any buffered events to the API."""
    if _client is None:
        return
    _client.flush()


__all__ = ["ACRClient", "init", "track", "flush", "instrument", "__version__"]
