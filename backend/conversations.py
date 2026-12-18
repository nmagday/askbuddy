"""Reads and writes conversations and messages (Modules sheet: conversations.py)."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from models import Conversation, Message


def get_conversation(db: Session, client_id: str, conversation_id: int):
    """Return the conversation, or None if it does not exist or is not this browser's."""
    conversation = db.get(Conversation, conversation_id)
    if conversation is None or conversation.client_id != client_id:
        return None
    return conversation


def list_conversations(db: Session, client_id: str):
    """This browser's conversations, newest first."""
    query = (
        select(Conversation)
        .where(Conversation.client_id == client_id)
        .order_by(Conversation.created_at.desc(), Conversation.id.desc())
    )
    return list(db.scalars(query))


def save_exchange(db: Session, client_id: str, conversation, user_text: str, reply_text: str):
    """Save the user message and the AI reply TOGETHER (one commit).

    If anything fails before the commit, nothing is saved at all.
    A new conversation is created when `conversation` is None.
    """
    if conversation is None:
        conversation = Conversation(title=user_text[:100], client_id=client_id)
        db.add(conversation)
    conversation.messages.append(Message(role="user", content=user_text))
    conversation.messages.append(Message(role="assistant", content=reply_text))
    db.commit()
    return conversation


def get_recent_messages(db: Session, conversation, limit: int):
    """The last `limit` saved messages of a conversation, oldest first.

    Returned in the format the AI service expects: [{"role": ..., "content": ...}].
    Returns an empty list for a new chat (conversation is None).
    """
    if conversation is None:
        return []
    query = (
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.id.desc())  # newest first, so that limit keeps the newest
        .limit(limit)
    )
    messages = [{"role": m.role, "content": m.content} for m in reversed(list(db.scalars(query)))]
    # The AI expects the conversation to start with a user message.
    if messages and messages[0]["role"] == "assistant":
        messages = messages[1:]
    return messages
