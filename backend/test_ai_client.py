"""Tests for ai_client.py: how the AI library's errors become our two errors (US-03)."""
import types

import httpx
import openai
import pytest

import config
from ai_client import AIServiceError, AITimeoutError, get_reply

MESSAGES = [{"role": "user", "content": "hi"}]


def fake_openai(monkeypatch, error=None, record=None):
    """Replaces openai.OpenAI with a fake that fails (or answers) on demand."""

    class FakeCompletions:
        def create(self, **kwargs):
            if error:
                raise error
            message = types.SimpleNamespace(content="ok")
            return types.SimpleNamespace(choices=[types.SimpleNamespace(message=message)])

    class FakeOpenAI:
        def __init__(self, **kwargs):
            if record is not None:
                record.update(kwargs)  # remember how the client was created
            self.chat = types.SimpleNamespace(completions=FakeCompletions())

    monkeypatch.setattr(openai, "OpenAI", FakeOpenAI)


def a_request():
    return httpx.Request("POST", "https://example.test/chat")


def test_ai_client_timeout_becomes_AITimeoutError(monkeypatch):  # TC-15
    fake_openai(monkeypatch, error=openai.APITimeoutError(request=a_request()))

    with pytest.raises(AITimeoutError):
        get_reply(MESSAGES)


def test_ai_client_api_error_becomes_AIServiceError(monkeypatch):  # TC-16
    fake_openai(monkeypatch, error=openai.APIConnectionError(request=a_request()))

    with pytest.raises(AIServiceError):
        get_reply(MESSAGES)


def test_ai_client_turns_retries_off(monkeypatch):  # TC-17 (DEF-03)
    created_with = {}
    fake_openai(monkeypatch, record=created_with)

    reply = get_reply(MESSAGES)

    assert reply == "ok"
    # Without this the library retries twice on its own, and 30 seconds becomes about 90.
    assert created_with["max_retries"] == 0
    assert created_with["timeout"] == config.AI_TIMEOUT_SECONDS
    assert created_with["base_url"] == config.OPENROUTER_BASE_URL
