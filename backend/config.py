"""Reads settings from backend/.env (Modules sheet: config.py).

US-01 needs only MAX_MESSAGE_LENGTH.
US-02 will add the OpenRouter key, model name and time limit.
"""
import os

from dotenv import load_dotenv

load_dotenv()  # copies the values in backend/.env into the environment

MAX_MESSAGE_LENGTH = int(os.environ.get("MAX_MESSAGE_LENGTH", "2000"))
