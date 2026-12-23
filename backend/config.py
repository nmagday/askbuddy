"""Reads settings from backend/.env (Modules sheet: config.py).

US-01 added MAX_MESSAGE_LENGTH. US-02 added the OpenRouter settings.
US-06 adds DATABASE_URL. US-05 adds HISTORY_LIMIT.
"""
import os

from dotenv import load_dotenv

load_dotenv()  # copies the values in backend/.env into the environment

MAX_MESSAGE_LENGTH = int(os.environ.get("MAX_MESSAGE_LENGTH", "2000"))

# How many saved messages are sent to the AI as the conversation so far (US-05).
# Keep it an even number: messages are saved in pairs (user, then assistant).
HISTORY_LIMIT = int(os.environ.get("HISTORY_LIMIT", "20"))

# Secrets and model choice: these live ONLY in backend/.env, never in the code.
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL = os.environ.get("OPENROUTER_MODEL", "")
AI_TIMEOUT_SECONDS = float(os.environ.get("AI_TIMEOUT_SECONDS", "30"))

# The database address contains the database password, so it is a secret too.
DATABASE_URL = os.environ.get("DATABASE_URL", "")

# Address of the OpenRouter API (not a secret). Only the tests change it, so that
# they talk to a fake AI service instead of the real one.
OPENROUTER_BASE_URL = os.environ.get("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1")