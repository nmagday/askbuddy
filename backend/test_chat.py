"""API tests for sending a message and getting the AI reply (US-01, US-02, US-03).

Every test name matches the 'Automated test' column of the Test Cases sheet.
"""
import config
from ai_client import AIServiceError, AITimeoutError


def test_chat_returns_reply_and_conversation_id(api, fake_ai):  # TC-01
    fake_ai.reply = "Python is a programming language."

    response = api.chat("What is Python?")

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Python is a programming language."
    assert isinstance(body["conversation_id"], int)


def test_chat_rejects_empty_message(api, fake_ai):  # TC-02 (ERR-01)
    response = api.chat("   ")

    assert response.status_code == 422
    assert response.json()["detail"] == "message must be 1 to 2000 characters"
    assert fake_ai.calls == []  # a rejected message never reaches the AI


def test_chat_rejects_too_long_message(api, fake_ai):  # TC-03 (ERR-02)
    response = api.chat("a" * 2001)

    assert response.status_code == 422
    assert fake_ai.calls == []


def test_chat_accepts_2000_characters(api, fake_ai):  # TC-04 (the limit itself is allowed)
    response = api.chat("a" * 2000)

    assert response.status_code == 200


def test_chat_returns_the_ai_reply(api, fake_ai):  # TC-08
    fake_ai.reply = "Hello from the fake AI"

    response = api.chat("What is Python?")

    assert response.json()["reply"] == "Hello from the fake AI"
    # The AI was called once, and it received exactly the user's message.
    assert fake_ai.calls == [[{"role": "user", "content": "What is Python?"}]]


def test_missing_api_key_gives_500(api, monkeypatch):  # TC-09 (ERR-06)
    # No fake AI here: the real get_reply runs and finds no key.
    monkeypatch.setattr(config, "OPENROUTER_API_KEY", "")

    response = api.chat("What is Python?")

    assert response.status_code == 500
    assert response.json()["detail"] == "Unexpected server error"
    assert "test-key" not in response.text


def test_missing_model_gives_500(api, monkeypatch):  # TC-56 (ERR-06)
    monkeypatch.setattr(config, "OPENROUTER_MODEL", "")

    response = api.chat("What is Python?")

    assert response.status_code == 500
    assert response.json()["detail"] == "Unexpected server error"


def test_ai_timeout_gives_503(api, fake_ai, rows):  # TC-12 (ERR-03)
    fake_ai.error = AITimeoutError("no answer in 30 seconds")

    response = api.chat("What is Python?")

    assert response.status_code == 503
    assert response.json()["detail"] == "AI service timed out"
    assert rows() == (0, 0)  # nothing is saved when the AI fails


def test_ai_error_gives_502(api, fake_ai, rows):  # TC-13 (ERR-04)
    fake_ai.error = AIServiceError("the AI service returned an error")

    response = api.chat("What is Python?")

    assert response.status_code == 502
    assert response.json()["detail"] == "AI service error"
    assert rows() == (0, 0)


def test_unexpected_error_gives_500(api, fake_ai):  # TC-14 (ERR-06)
    fake_ai.error = ValueError("something nobody planned for")

    response = api.chat("What is Python?")

    assert response.status_code == 500
    assert response.json()["detail"] == "Unexpected server error"
