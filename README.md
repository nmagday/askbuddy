# AskBuddy

A simple web chatbot: type a question, get an AI-written answer, and (from Sprint 2) come back to your past conversations.
Built as an Agile SDLC training project with React, FastAPI, PostgreSQL, Pytest and Playwright. The AI service is called through OpenRouter.

## What to install

- Git, VS Code
- Node.js (LTS)
- Python 3.12 or newer
- PostgreSQL (needed from Sprint 2)
- An OpenRouter API key (openrouter.ai)

## Run the backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install "fastapi[standard]" openai python-dotenv ruff
pip freeze > requirements.txt     # first time only
fastapi dev main.py
```

On later runs, activate the environment and run `pip install -r requirements.txt` if packages changed.
The API docs open at http://127.0.0.1:8000/docs

## Run the frontend

Open a new terminal in the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open the app at **http://localhost:5173** (always `localhost`, not `127.0.0.1`).

## Settings (.env)

Copy `backend/.env.example` to `backend/.env` and fill in your own values.
Never commit `.env`.

| Variable | Meaning |
|---|---|
| `OPENROUTER_API_KEY` | Your OpenRouter key |
| `OPENROUTER_MODEL` | Model name from openrouter.ai/models (format `provider/model`) |
| `AI_TIMEOUT_SECONDS` | How long to wait for the AI before showing an error (30) |
| `MAX_MESSAGE_LENGTH` | Longest message accepted (2000) |

## Project layout

```
askbuddy/
├─ backend/        FastAPI app (main.py, schemas.py, ai_client.py, config.py)
├─ frontend/       Vite + React app (created with npm create vite)
├─ docs/design/    Phase 2 design files (wireframes, diagrams, workbook)
├─ .gitignore
└─ README.md
```
