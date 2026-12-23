"""Shared test setup (Phase 4, Step 3).

Pytest loads this file before the tests. It makes sure that:
  1. the tests use the TEST database, never your real one,
  2. the tests can never reach the real AI service or use your real key,
  3. every test starts with empty tables.
"""
import os

import pytest
from dotenv import load_dotenv
from sqlalchemy.engine import make_url

load_dotenv()  # reads backend/.env (it does not overwrite variables that are already set)

# --- 1. The test database. The password stays in backend/.env, not in this file. ---
TEST_DATABASE_URL = os.environ.get("TEST_DATABASE_URL", "")
if not TEST_DATABASE_URL:
    raise pytest.UsageError("TEST_DATABASE_URL is missing. Add it to backend/.env")
if not (make_url(TEST_DATABASE_URL).database or "").endswith("_test"):
    # The tests delete all tables before each test. This guard protects your real chats.
    raise pytest.UsageError(
        "TEST_DATABASE_URL must point to a database whose name ends in _test (for example askbuddy_test)"
    )

# --- 2. Settings for the app under test. This must happen BEFORE the app is imported. ---
os.environ["DATABASE_URL"] = TEST_DATABASE_URL
os.environ["OPENROUTER_API_KEY"] = "test-key"  # never your real key
os.environ["OPENROUTER_MODEL"] = "test/model"
os.environ["OPENROUTER_BASE_URL"] = "http://127.0.0.1:9/api/v1"  # nothing listens here
os.environ["AI_TIMEOUT_SECONDS"] = "30"
os.environ["MAX_MESSAGE_LENGTH"] = "2000"
os.environ["HISTORY_LIMIT"] = "20"

# --- 3. Empty tables before every test (autouse = runs for every test). ---
@pytest.fixture(autouse=True)
def clean_database():
    import main  # imported here, after the settings above

    main.Base.metadata.drop_all(main.engine)
    main.Base.metadata.create_all(main.engine)


class FakeAI:
    """Stands in for ai_client.get_reply. It records what the app sends to the AI."""

    def __init__(self):
        self.calls = []  # one entry per call: the list of messages the AI received
        self.reply = "Fake AI reply"
        self.error = None  # set an exception here to make the fake AI fail

    def __call__(self, messages):
        self.calls.append(messages)
        if self.error:
            raise self.error
        return self.reply


@pytest.fixture
def fake_ai(monkeypatch):
    import main

    ai = FakeAI()
    # Patch the name that main.py uses ("patch where it is used").
    monkeypatch.setattr(main, "get_reply", ai)
    return ai


class Api:
    """Small helper so that the tests read like the story: api.chat(...)."""

    def __init__(self, client):
        self.client = client

    def chat(self, message, conversation_id=None, client_id="client-A"):
        return self.client.post(
            "/api/chat",
            json={"message": message, "conversation_id": conversation_id},
            headers={"X-Client-Id": client_id},
        )

    def conversations(self, client_id="client-A"):
        return self.client.get("/api/conversations", headers={"X-Client-Id": client_id})

    def conversation(self, conversation_id, client_id="client-A"):
        return self.client.get(
            f"/api/conversations/{conversation_id}", headers={"X-Client-Id": client_id}
        )


@pytest.fixture
def api():
    from fastapi.testclient import TestClient

    import main

    return Api(TestClient(main.app))


@pytest.fixture
def rows():
    """Returns a function that counts the rows in the test database."""

    from sqlalchemy import func, select
    from sqlalchemy.orm import Session

    import main
    from models import Conversation, Message

    def count():
        with Session(main.engine) as db:
            conversations = db.scalar(select(func.count()).select_from(Conversation))
            messages = db.scalar(select(func.count()).select_from(Message))
        return conversations, messages

    return count


@pytest.fixture
def seed():
    """Returns a function that saves a conversation with `pairs` question/answer pairs."""

    from sqlalchemy.orm import Session

    import main
    from models import Conversation, Message

    def make(pairs, client_id="client-A", title="Seeded conversation"):
        with Session(main.engine) as db:
            conversation = Conversation(title=title, client_id=client_id)
            for i in range(1, pairs + 1):
                conversation.messages.append(Message(role="user", content=f"Question {i}"))
                conversation.messages.append(Message(role="assistant", content=f"Answer {i}"))
            db.add(conversation)
            db.commit()
            return conversation.id

    return make
