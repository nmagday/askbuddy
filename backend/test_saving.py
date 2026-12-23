"""API tests for saving conversations and for the database errors (US-06)."""
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

import main
from models import Conversation, Message


def unreachable_database():
    """A database engine that cannot connect (nothing listens on port 1)."""
    return create_engine(
        "postgresql+psycopg://nobody:nothing@127.0.0.1:1/none",
        connect_args={"connect_timeout": 1},
    )


def test_chat_saves_both_messages(api, fake_ai):  # TC-34
    fake_ai.reply = "Python is a programming language."

    api.chat("What is Python?")

    with Session(main.engine) as db:
        conversations = list(db.scalars(select(Conversation)))
        messages = list(db.scalars(select(Message).order_by(Message.id)))
    assert len(conversations) == 1
    assert conversations[0].title == "What is Python?"
    assert [(m.role, m.content) for m in messages] == [
        ("user", "What is Python?"),
        ("assistant", "Python is a programming language."),
    ]


def test_same_conversation_keeps_adding_messages(api, fake_ai, rows):  # TC-35
    first = api.chat("first question").json()["conversation_id"]

    second = api.chat("second question", first).json()["conversation_id"]

    assert second == first
    assert rows() == (1, 4)


def test_title_is_cut_to_100_characters(api, fake_ai):  # TC-36
    conversation_id = api.chat("x" * 150).json()["conversation_id"]

    detail = api.conversation(conversation_id).json()
    assert detail["title"] == "x" * 100


def test_chat_requires_the_browser_id(fake_ai):  # TC-37
    client = TestClient(main.app)

    response = client.post("/api/chat", json={"message": "hello"})  # no X-Client-Id header

    assert response.status_code == 422
    assert fake_ai.calls == []


def test_other_browser_cannot_see_or_use_a_conversation(api, fake_ai):  # TC-38 (ERR-08)
    conversation_id = api.chat("my private question", client_id="client-A").json()["conversation_id"]

    assert api.chat("hello", conversation_id, client_id="client-B").status_code == 404
    assert api.conversation(conversation_id, client_id="client-B").status_code == 404
    assert api.conversations(client_id="client-B").json() == []


def test_database_down_gives_503_and_skips_the_ai(api, fake_ai, monkeypatch):  # TC-39 (ERR-07, DEF-02)
    monkeypatch.setattr(main, "engine", unreachable_database())

    response = api.chat("the first message of a new chat")

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"
    assert fake_ai.calls == []  # the AI was not called (and not paid for)


def test_failed_save_leaves_nothing_half_saved(api, fake_ai, rows):  # TC-40
    # PostgreSQL refuses the NUL character, so the save fails after the AI has answered.
    response = api.chat("a message with a bad \x00 character")

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"
    assert len(fake_ai.calls) == 1  # the AI did answer
    assert rows() == (0, 0)  # but neither the conversation nor any message was saved


def test_list_with_database_down_gives_503(api, monkeypatch):  # TC-41 (ERR-07)
    monkeypatch.setattr(main, "engine", unreachable_database())

    response = api.conversations()

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"


def test_open_with_database_down_gives_503(api, fake_ai, monkeypatch):  # TC-57 (ERR-07)
    conversation_id = api.chat("a saved chat").json()["conversation_id"]
    monkeypatch.setattr(main, "engine", unreachable_database())

    response = api.conversation(conversation_id)

    assert response.status_code == 503
    assert response.json()["detail"] == "Database unavailable"
