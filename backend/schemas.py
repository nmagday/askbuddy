"""Request and reply data shapes, with the message length rule
(Modules sheet: schemas.py)."""
from pydantic import BaseModel

from config import MAX_MESSAGE_LENGTH


class ChatRequest(BaseModel):
    message: str


class ChatResponse(BaseModel):
    reply: str


def check_message(message: str) -> str | None:
    """Return a problem description if the message is not allowed, else None.

    Rule from the Phase 2 design (ERR-01 and ERR-02): 1 to 2000 characters,
    and not only spaces.
    """
    if not message.strip() or len(message) > MAX_MESSAGE_LENGTH:
        return f"message must be 1 to {MAX_MESSAGE_LENGTH} characters"
    return None
