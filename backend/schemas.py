"""Request and reply data shapes, with the message length rule
(Modules sheet: schemas.py)."""
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from config import MAX_MESSAGE_LENGTH


class ChatRequest(BaseModel):
    message: str
    conversation_id: int | None = None  # None means "start a new conversation"


class ChatResponse(BaseModel):
    reply: str
    conversation_id: int


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # read the data from a database object

    role: str
    content: str


class ConversationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    created_at: datetime


class ConversationDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    messages: list[MessageOut]


def check_message(message: str) -> str | None:
    """Return a problem description if the message is not allowed, else None.

    Rule from the Phase 2 design (ERR-01 and ERR-02): 1 to 2000 characters,
    and not only spaces.
    """
    if not message.strip() or len(message) > MAX_MESSAGE_LENGTH:
        return f"message must be 1 to {MAX_MESSAGE_LENGTH} characters"
    return None
