"""Calls the AI service through OpenRouter (Modules sheet: ai_client.py).

The only module that talks to the AI service. OpenRouter uses the same
format as the OpenAI Python package, so we use that package with
OpenRouter's address and our OpenRouter key.
"""
from openai import OpenAI

import config


def get_reply(message: str) -> str:
    """Send one user message to the AI service and return its reply text."""
    # Check the settings ourselves. If the key is missing, the OpenAI package
    # would quietly look for a different key (OPENAI_API_KEY) and fail later
    # with a confusing 401 error.
    if not config.OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY is missing. Add it to backend/.env")
    if not config.OPENROUTER_MODEL:
        raise RuntimeError("OPENROUTER_MODEL is missing. Add it to backend/.env")

    client = OpenAI(
        base_url=config.OPENROUTER_BASE_URL,
        api_key=config.OPENROUTER_API_KEY,
        timeout=config.AI_TIMEOUT_SECONDS,
    )
    response = client.chat.completions.create(
        model=config.OPENROUTER_MODEL,
        messages=[{"role": "user", "content": message}],
    )
    return response.choices[0].message.content or ""
