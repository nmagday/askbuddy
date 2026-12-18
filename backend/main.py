"""AskBuddy backend: FastAPI app and endpoints (Modules sheet: main.py).

Built story by story:
  US-01  POST /api/chat (API-01): receives a message and checks it
  US-02  real AI reply via ai_client.py
  US-03  timeout and error responses (ERR-03 to ERR-06)
  US-05  sends the last saved messages to the AI, so it remembers the chat
  US-06  saves conversations; GET /api/conversations (API-02, API-03); ERR-07, ERR-08
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

import models  # noqa: F401  (loading it registers the tables on Base)
from ai_client import AIServiceError, AITimeoutError, get_reply
from config import HISTORY_LIMIT
from conversations import (
    get_conversation,
    get_recent_messages,
    list_conversations,
    save_exchange,
)
from database import Base, engine
from schemas import (
    ChatRequest,
    ChatResponse,
    ConversationDetail,
    ConversationSummary,
    check_message,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("askbuddy")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create the tables that do not exist yet. Needs PostgreSQL to be running.
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="AskBuddy API", lifespan=lifespan)

# Lets the React dev server (port 5173) call this API (port 8000).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def database_unavailable(error: Exception) -> HTTPException:
    """ERR-07: log the technical details, give the browser a clean 503."""
    logger.exception("Database error: %s", error)
    return HTTPException(status_code=503, detail="Database unavailable")


@app.post("/api/chat", response_model=ChatResponse)  # API-01
def chat(request: ChatRequest, x_client_id: str = Header(max_length=36)):
    problem = check_message(request.message)
    if problem:
        raise HTTPException(status_code=422, detail=problem)  # ERR-01, ERR-02

    try:
        with Session(engine) as db:
            # ERR-07 early: if the database is down, stop here and do not call the AI.
            db.execute(text("SELECT 1"))

            conversation = None
            if request.conversation_id is not None:
                conversation = get_conversation(db, x_client_id, request.conversation_id)
                if conversation is None:  # ERR-08
                    raise HTTPException(status_code=404, detail="conversation not found")

            # US-05: the AI only remembers what we send it, so send the chat so far
            # (the last HISTORY_LIMIT saved messages) plus the new message.
            history = get_recent_messages(db, conversation, HISTORY_LIMIT)
            reply = get_reply([*history, {"role": "user", "content": request.message}])

            # Only after a successful answer: save both messages together.
            conversation = save_exchange(
                db, x_client_id, conversation, request.message, reply
            )
            return ChatResponse(reply=reply, conversation_id=conversation.id)
    except HTTPException:
        raise
    except AITimeoutError as error:  # ERR-03
        logger.warning("AI service timed out: %s", error)
        raise HTTPException(status_code=503, detail="AI service timed out")
    except AIServiceError as error:  # ERR-04
        logger.warning("AI service error: %s", error)
        raise HTTPException(status_code=502, detail="AI service error")
    except SQLAlchemyError as error:  # ERR-07 (the session rolls back by itself)
        raise database_unavailable(error)
    except Exception:  # ERR-06: anything unexpected, for example a missing API key
        logger.exception("Unexpected error in /api/chat")
        raise HTTPException(status_code=500, detail="Unexpected server error")


@app.get("/api/conversations", response_model=list[ConversationSummary])  # API-02
def get_conversations(x_client_id: str = Header(max_length=36)):
    try:
        with Session(engine) as db:
            # Convert inside the 'with': after it, the database session is closed.
            return [
                ConversationSummary.model_validate(c)
                for c in list_conversations(db, x_client_id)
            ]
    except SQLAlchemyError as error:  # ERR-07
        raise database_unavailable(error)


@app.get("/api/conversations/{conversation_id}", response_model=ConversationDetail)  # API-03
def get_one_conversation(conversation_id: int, x_client_id: str = Header(max_length=36)):
    try:
        with Session(engine) as db:
            conversation = get_conversation(db, x_client_id, conversation_id)
            if conversation is None:  # ERR-08
                raise HTTPException(status_code=404, detail="conversation not found")
            return ConversationDetail.model_validate(conversation)  # inside the 'with'
    except HTTPException:
        raise
    except SQLAlchemyError as error:  # ERR-07
        raise database_unavailable(error)
