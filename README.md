# AskBuddy

A simple web chatbot: type a question, get an AI-written answer, follow up with more questions, and come back to your past conversations.
Built as an Agile SDLC training project with React, FastAPI, PostgreSQL, Pytest and Playwright. The AI service is called through OpenRouter.

## What to install

- Git, VS Code
- Node.js (LTS)
- Python 3.12 or newer
- PostgreSQL
- An OpenRouter API key (openrouter.ai)

## Create the database (once)

The app saves conversations in PostgreSQL. Create an empty database called `askbuddy`:

- In **pgAdmin**: right-click Databases, Create, Database, name it `askbuddy`, or
- In PowerShell: `psql -U postgres -c "CREATE DATABASE askbuddy;"`

The backend creates its two tables (`conversations` and `messages`) by itself when it starts.
PostgreSQL must be running before you start the backend.

## Run the backend (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install "fastapi[standard]" openai python-dotenv ruff sqlalchemy "psycopg[binary]"
pip freeze > requirements.txt     # after installing new packages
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
| `HISTORY_LIMIT` | How many saved messages are sent to the AI so it remembers the chat (20, keep it even) |
| `TEST_DATABASE_URL` | An empty database only for the tests. Its name must end in `_test` (for example `askbuddy_test`). The tests delete everything in it |
| `DATABASE_URL` | Your database address, for example `postgresql+psycopg://postgres:your-password@localhost:5432/askbuddy`. Special characters in the password must be URL-encoded (`@` becomes `%40`) |

## Project layout

```
askbuddy/
├─ backend/        FastAPI app (main.py, schemas.py, ai_client.py, config.py,
│                  database.py, models.py, conversations.py)
│                  and its Pytest tests (conftest.py, test_*.py)
├─ frontend/       Vite + React app (created with npm create vite)
│                  and its Playwright tests (e2e/)
├─ docs/design/    Phase 2 design files (wireframes, diagrams, workbook)
├─ .gitignore
└─ README.md
```

## What the app does

- Ask a question and get an answer; the chatbot remembers the earlier messages of the same chat.
- Your conversations are saved. After a refresh, your newest conversation opens.
- The sidebar lists your past conversations (newest first). Click one to open it, or press **New chat**.
- There is no login: the app tells browsers apart with an ID kept in your browser, so another browser sees a different list.
- If the AI or the database is not available, you see a clear message and a **Try again** button.

## Run the tests

One-time setup: create an empty database called `askbuddy_test` and add `TEST_DATABASE_URL` to `backend\.env`
(see `backend\.env.example`). The tests never use your real database and never call the real AI.

**API tests (Pytest)**

```powershell
cd backend
.venv\Scripts\activate
pytest -v
```

Coverage report:

```powershell
pytest --cov=main --cov=models --cov=conversations --cov=schemas --cov=ai_client --cov=config --cov=database --cov-report=term-missing
```

**Browser tests (Playwright)**. Stop your normal backend first (both use port 8000).

```powershell
# Terminal 1: the test backend (test database + fake AI)
cd backend
.\start-test-backend.ps1

# Terminal 2: the tests (Playwright starts the fake AI server and the frontend for you)
cd frontend
npx playwright test
npx playwright show-report      # opens the HTML report
```

If PowerShell refuses to run the script, use:
`powershell -ExecutionPolicy Bypass -File .\start-test-backend.ps1`

## Checks before every commit

```powershell
cd backend
.venv\Scripts\activate
ruff check .
pytest
cd ..\frontend
npm run lint
```
