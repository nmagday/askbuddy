"""Reads settings from backend/.env (Modules sheet: config.py).

US-01 added MAX_MESSAGE_LENGTH.
US-02 adds the OpenRouter settings. US-03 uses AI_TIMEOUT_SECONDS for errors.
"""
import os

from dotenv import load_dotenv

load_dotenv()  # copies the values in backend/.env into the environment

MAX_MESSAGE_LENGTH = int(os.environ.get("MAX_MESSAGE_LENGTH", "2000"))

# Secrets and model choice: these live ONLY in backend/.env, never in the code.
OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
OPENROUTER_MODEL = os.environ.get("OPENROUTER_MODEL", "")
AI_TIMEOUT_SECONDS = float(os.environ.get("AI_TIMEOUT_SECONDS", "30"))

# Fixed address of the OpenRouter API (not a secret).
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
