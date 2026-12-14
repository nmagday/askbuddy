"""AskBuddy backend: FastAPI app and endpoints (Modules sheet: main.py).

Built story by story:
  US-01  POST /api/chat (API-01): receives a message and checks it
  US-02  real AI reply via ai_client.py
  US-03  timeout and error responses (ERR-03 to ERR-06)
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from ai_client import get_reply
from schemas import ChatRequest, ChatResponse, check_message

app = FastAPI(title="AskBuddy API")

# Lets the React dev server (port 5173) call this API (port 8000).
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/api/chat", response_model=ChatResponse)  # API-01
def chat(request: ChatRequest):
    problem = check_message(request.message)
    if problem:
        raise HTTPException(status_code=422, detail=problem)  # ERR-01, ERR-02

    # US-02: ask the AI service. US-03 will turn AI failures into clean
    # error responses (ERR-03 to ERR-06).
    return ChatResponse(reply=get_reply(request.message))
