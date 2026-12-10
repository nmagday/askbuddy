"""AskBuddy backend: FastAPI app and endpoints (Modules sheet: main.py).

Built story by story:
  US-01  POST /api/chat (API-01) - receives a message, placeholder reply
  US-02  real AI reply via ai_client.py
  US-03  timeout and error responses (ERR-03 to ERR-06)
"""
from fastapi import FastAPI

app = FastAPI(title="AskBuddy API")
