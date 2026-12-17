"""Calls the AI service through OpenRouter (Modules sheet: ai_client.py).

The only module that talks to the AI service. OpenRouter uses the same
format as the OpenAI Python package, so we use that package with
OpenRouter's address and our OpenRouter key.
"""
import openai

import config


class AITimeoutError(Exception):
    """The AI service did not answer in time (ERR-03)."""


class AIServiceError(Exception):
    """The AI service returned an error or could not be reached (ERR-04)."""


def get_reply(messages: list[dict]) -> str:
    """Send the conversation so far to the AI service and return its reply text.

    `messages` looks like [{"role": "user", "content": "..."}, ...] and ends
    with the new user message.
    """
    # Check the settings ourselves. If the key is missing, the OpenAI package
    # would quietly look for a different key (OPENAI_API_KEY) and fail later
    # with a confusing 401 error.
    if not config.OPENROUTER_API_KEY:
        raise RuntimeError("OPENROUTER_API_KEY is missing. Add it to backend/.env")
    if not config.OPENROUTER_MODEL:
        raise RuntimeError("OPENROUTER_MODEL is missing. Add it to backend/.env")

    client = openai.OpenAI(
        base_url=config.OPENROUTER_BASE_URL,
        api_key=config.OPENROUTER_API_KEY,
        timeout=config.AI_TIMEOUT_SECONDS,
        # By default the package silently retries up to 2 times, which would
        # turn our 30 second limit into about 90 seconds. We want one try.
        max_retries=0,
    )
    try:
        response = client.chat.completions.create(
            model=config.OPENROUTER_MODEL,
            messages=messages,
        )
    except openai.APITimeoutError as error:  # must come before APIError
        raise AITimeoutError(str(error)) from error
    except openai.APIError as error:
        raise AIServiceError(f"{type(error).__name__}: {error}") from error

    return response.choices[0].message.content or ""
