"""Tests for ACRClient — buffering, flushing, enrichment, error resilience."""

from __future__ import annotations

import json
from unittest import mock

import pytest

import acr
from acr.client import ACRClient
from acr.instruments import _estimate_cost, instrument


# ----------------------------------------------------------------- ACRClient


def test_client_requires_api_key():
    with pytest.raises(ValueError, match="api_key"):
        ACRClient(api_key="", project="p")


def test_client_requires_project():
    with pytest.raises(ValueError, match="project"):
        ACRClient(api_key="k", project="")


def test_track_enriches_event():
    client = ACRClient(api_key="k", project="my-app", batch_size=1000)
    client.track({"model": "claude-sonnet-4-5", "input_tokens": 10, "output_tokens": 5})
    assert client.stats()["buffered"] == 1
    event = client._buffer[0]
    assert event["project"] == "my-app"
    assert "ts" in event
    assert event["model"] == "claude-sonnet-4-5"


def test_track_preserves_explicit_project():
    client = ACRClient(api_key="k", project="default", batch_size=1000)
    client.track({"model": "m", "input_tokens": 1, "output_tokens": 1, "project": "override"})
    assert client._buffer[0]["project"] == "override"


def test_buffer_overflow_drops_oldest():
    client = ACRClient(api_key="k", project="p", batch_size=100_000)
    # Patch MAX_BUFFER for fast test.
    with mock.patch("acr.client.MAX_BUFFER", 3):
        for i in range(5):
            client.track({"model": "m", "input_tokens": i, "output_tokens": 0})
    stats = client.stats()
    assert stats["buffered"] == 3
    assert stats["dropped"] == 2


def test_flush_clears_buffer_on_success():
    client = ACRClient(api_key="k", project="p", batch_size=1000)
    client.track({"model": "m", "input_tokens": 1, "output_tokens": 1})

    with mock.patch.object(client, "_post_batch") as mock_post:
        sent = client.flush()

    assert sent == 1
    mock_post.assert_called_once()
    assert client.stats()["buffered"] == 0
    assert client.stats()["sent"] == 1


def test_flush_requeues_on_failure():
    client = ACRClient(api_key="k", project="p", batch_size=1000)
    client.track({"model": "m", "input_tokens": 1, "output_tokens": 1})

    with mock.patch.object(client, "_post_batch", side_effect=RuntimeError("network")):
        sent = client.flush()

    assert sent == 0
    assert client.stats()["buffered"] == 1  # event re-queued, not lost
    assert client.stats()["sent"] == 0


def test_auto_flush_at_batch_size():
    client = ACRClient(api_key="k", project="p", batch_size=2)
    with mock.patch.object(client, "_post_batch") as mock_post:
        client.track({"model": "m", "input_tokens": 1, "output_tokens": 1})
        assert mock_post.call_count == 0  # below batch size
        client.track({"model": "m", "input_tokens": 1, "output_tokens": 1})
        assert mock_post.call_count == 1  # batch_size reached → flushed


def test_post_batch_payload_shape():
    client = ACRClient(api_key="my-key", project="p")

    with mock.patch("acr.client.urlrequest.urlopen") as mock_urlopen:
        mock_urlopen.return_value.__enter__ = lambda s: mock.Mock(status=202)
        mock_urlopen.return_value.__exit__ = lambda s, *a: None
        client._post_batch([{"model": "m", "input_tokens": 1, "output_tokens": 1}])

    args, _ = mock_urlopen.call_args
    req = args[0]
    assert req.full_url.endswith("/events")
    assert req.headers["Authorization"] == "Bearer my-key"
    body = json.loads(req.data)
    assert "events" in body
    assert body["events"][0]["model"] == "m"


# ----------------------------------------------------------- module init/track


def test_module_init_sets_global_client():
    client = acr.init(api_key="k", project="p")
    assert acr._client is client
    assert isinstance(client, ACRClient)


def test_module_track_requires_init(monkeypatch):
    monkeypatch.setattr(acr, "_client", None)
    with pytest.raises(RuntimeError, match="init"):
        acr.track({"model": "m", "input_tokens": 1, "output_tokens": 1})


def test_module_flush_no_op_without_init(monkeypatch):
    monkeypatch.setattr(acr, "_client", None)
    # Should not raise.
    acr.flush()


# ------------------------------------------------------------- cost estimator


def test_estimate_cost_known_anthropic_model():
    cost = _estimate_cost("claude-sonnet-4-5", 1_000_000, 0)
    assert cost == 3.0


def test_estimate_cost_known_openai_model():
    cost = _estimate_cost("gpt-4o-mini", 1_000_000, 1_000_000)
    # 0.15 + 0.60 = 0.75
    assert cost == 0.75


def test_estimate_cost_unknown_model_returns_zero():
    cost = _estimate_cost("future-model-9000", 100, 100)
    assert cost == 0.0


def test_estimate_cost_fuzzy_match_on_family():
    # claude-sonnet-4-5-20260101 should match claude-sonnet-4-5 prefix.
    cost = _estimate_cost("claude-sonnet-4-5-20260101", 1_000_000, 0)
    assert cost == 3.0


# ------------------------------------------------------------- instrumentation


def test_instrument_unknown_client_raises():
    acr.init(api_key="k", project="p")

    class FakeClient:
        pass

    with pytest.raises(TypeError, match="Don't know how to instrument"):
        instrument(FakeClient())


def test_instrument_anthropic_wraps_messages_create():
    acr.init(api_key="k", project="p")

    class FakeUsage:
        input_tokens = 100
        output_tokens = 50
        cache_read_input_tokens = 0
        cache_creation_input_tokens = 0

    class FakeResponse:
        usage = FakeUsage()

    class FakeMessages:
        def create(self, **kwargs):
            return FakeResponse()

    class Anthropic:
        """Class name 'Anthropic' triggers wrap path."""
        def __init__(self):
            self.messages = FakeMessages()

    client = Anthropic()
    instrument(client)

    # Real call goes through wrapper.
    with mock.patch.object(acr._client, "track") as mock_track:
        client.messages.create(model="claude-sonnet-4-5", max_tokens=10)

    mock_track.assert_called_once()
    event = mock_track.call_args[0][0]
    assert event["model"] == "claude-sonnet-4-5"
    assert event["input_tokens"] == 100
    assert event["output_tokens"] == 50
    assert event["provider"] == "anthropic"
    # 100 in @ $3/M + 50 out @ $15/M = 0.0003 + 0.00075 = 0.001050
    assert event["cost_usd"] == 0.00105
    assert "latency_ms" in event


def test_instrument_openai_wraps_chat_completions_create():
    acr.init(api_key="k", project="p")

    class FakeUsage:
        prompt_tokens = 200
        completion_tokens = 100

    class FakeResponse:
        usage = FakeUsage()

    class FakeCompletions:
        def create(self, **kwargs):
            return FakeResponse()

    class FakeChat:
        completions = FakeCompletions()

    class OpenAI:
        chat = FakeChat()

    client = OpenAI()
    instrument(client, agent_id="my-agent")

    with mock.patch.object(acr._client, "track") as mock_track:
        client.chat.completions.create(model="gpt-4o-mini")

    mock_track.assert_called_once()
    event = mock_track.call_args[0][0]
    assert event["model"] == "gpt-4o-mini"
    assert event["provider"] == "openai"
    assert event["input_tokens"] == 200
    assert event["output_tokens"] == 100
    assert event["agent_id"] == "my-agent"


def test_instrument_requires_init(monkeypatch):
    monkeypatch.setattr(acr, "_client", None)

    class Anthropic:
        pass

    with pytest.raises(RuntimeError, match="init"):
        instrument(Anthropic())
