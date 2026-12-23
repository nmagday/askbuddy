"""API tests for the chatbot's memory (US-05)."""
from sqlalchemy.orm import Session

import main
from ai_client import AIServiceError
from conversations import get_conversation, get_recent_messages


def test_follow_up_sends_the_earlier_messages(api, fake_ai):  # TC-28
    fake_ai.reply = "Python is a programming language."
    first = api.chat("What is Python?")
    conversation_id = first.json()["conversation_id"]

    api.chat("Who created it?", conversation_id)

    # The second call to the AI contains the whole chat so far, in order.
    assert fake_ai.calls[1] == [
        {"role": "user", "content": "What is Python?"},
        {"role": "assistant", "content": "Python is a programming language."},
        {"role": "user", "content": "Who created it?"},
    ]


def test_long_conversation_sends_only_the_recent_messages(api, fake_ai, seed, rows):  # TC-29
    conversation_id = seed(pairs=30)  # 60 saved messages: Question 1 ... Answer 30

    response = api.chat("Question 31", conversation_id)

    assert response.status_code == 200
    sent = fake_ai.calls[-1]
    assert len(sent) == 21  # the last 20 saved messages plus the new one
    assert sent[0] == {"role": "user", "content": "Question 21"}
    assert sent[-1] == {"role": "user", "content": "Question 31"}
    assert rows()[1] == 62  # nothing is deleted: 60 old messages plus the 2 new ones


def test_new_chat_has_no_memory(api, fake_ai):  # TC-30
    api.chat("What is Python?")

    api.chat("Who created it?")  # no conversation_id: a new chat

    assert fake_ai.calls[1] == [{"role": "user", "content": "Who created it?"}]


def test_failed_message_is_not_remembered(api, fake_ai, rows):  # TC-31
    fake_ai.reply = "First answer"
    conversation_id = api.chat("first question").json()["conversation_id"]

    fake_ai.error = AIServiceError("the AI is down")
    assert api.chat("will fail", conversation_id).status_code == 502

    fake_ai.error = None
    fake_ai.reply = "Second answer"
    assert api.chat("try again", conversation_id).status_code == 200

    last_call = fake_ai.calls[-1]
    assert all(m["content"] != "will fail" for m in last_call)  # the failed text is not history
    assert [m["content"] for m in last_call] == ["first question", "First answer", "try again"]
    assert rows()[1] == 4  # 2 + 2: the failed message was never saved


def test_history_window_starts_with_a_user_message(api, fake_ai, seed):  # TC-32
    conversation_id = seed(pairs=6)  # 12 messages: user, assistant, user, assistant, ...

    with Session(main.engine) as db:
        conversation = get_conversation(db, "client-A", conversation_id)
        window = get_recent_messages(db, conversation, 5)  # odd on purpose

    # The last 5 messages would start with an assistant message. It is dropped.
    assert window[0]["role"] == "user"
    assert len(window) == 4
