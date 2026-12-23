"""API tests for the history list and for opening a conversation (US-07)."""


def test_list_conversations_newest_first(api, fake_ai):  # TC-46
    api.chat("first chat")
    api.chat("second chat")  # no conversation_id: a second conversation

    response = api.conversations()

    assert response.status_code == 200
    listed = response.json()
    assert [c["title"] for c in listed] == ["second chat", "first chat"]
    assert set(listed[0]) == {"id", "title", "created_at"}


def test_get_one_conversation_with_its_messages(api, fake_ai):  # TC-47
    fake_ai.reply = "an answer"
    conversation_id = api.chat("question one").json()["conversation_id"]
    api.chat("question two", conversation_id)

    response = api.conversation(conversation_id)

    assert response.status_code == 200
    detail = response.json()
    assert detail["title"] == "question one"
    assert [(m["role"], m["content"]) for m in detail["messages"]] == [
        ("user", "question one"),
        ("assistant", "an answer"),
        ("user", "question two"),
        ("assistant", "an answer"),
    ]


def test_unknown_conversation_gives_404(api):  # TC-48 (ERR-08)
    response = api.conversation(9999)

    assert response.status_code == 404
    assert response.json()["detail"] == "conversation not found"
