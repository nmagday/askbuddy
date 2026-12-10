# AskBuddy: Phase 2 design diagrams (Mermaid)

Open this file on GitHub, or paste any block into https://mermaid.live.

## Step 2: System architecture

```mermaid
---
title: "AskBuddy - System architecture"
---
flowchart LR
    BROWSER["<b>Browser</b><br/>React app"]:::browser
    APP["<b>Backend</b><br/>FastAPI<br/><br/><b>Secrets: API key in .env</b><br/>(never in code or Git)"]:::backend
    DB[("<b>Database</b><br/>PostgreSQL<br/>(Sprint 2)")]:::db
    AI["<b>External service</b><br/>OpenRouter (AI models)"]:::external

    BROWSER -->|"HTTPS · JSON"| APP
    APP -->|"HTTPS · API key"| AI
    APP -.->|"SQL"| DB

    %% Rule: the browser never calls the AI service directly. Only the backend does.
    %% Dashed border = not needed in Sprint 1 (saved history comes in Sprint 2).

    classDef browser fill:#dae8fc,stroke:#6c8ebf,stroke-width:2px,color:#222
    classDef backend fill:#d5e8d4,stroke:#82b366,stroke-width:2px,color:#222
    classDef db fill:#fff2cc,stroke:#d6b656,stroke-width:2px,stroke-dasharray:6 4,color:#222
    classDef external fill:#f8cecc,stroke:#b85450,stroke-width:2px,color:#222
```

## Step 3: ERD (draft, confirm on Day 6)

```mermaid
---
title: "AskBuddy - ERD (DRAFT, confirm on Day 6)"
---
erDiagram
    conversations ||--|{ messages : "has many"

    conversations {
        SERIAL id PK
        VARCHAR(100) title "first message, cut to 100 characters (US-07)"
        VARCHAR(36) client_id "browser ID, no login in this release"
        TIMESTAMP created_at
    }

    messages {
        SERIAL id PK
        INTEGER conversation_id FK "points to conversations.id"
        VARCHAR(10) role "user or assistant"
        TEXT content
        TIMESTAMP created_at
    }
```

## Step 5: Sequence diagram 1, main flow

```mermaid
---
title: "AskBuddy - Sequence diagram 1, main flow (US-01, US-02, US-03, US-04)"
---
sequenceDiagram
    autonumber
    actor U as User
    participant R as React
    participant F as FastAPI
    participant A as AI service (OpenRouter)

    U->>R: Type a message, click Send
    R->>R: Check: not empty, max 2000 characters
    R-->>U: Show "thinking...", disable Send
    R->>F: POST /api/chat {"message": "..."}
    F->>A: Send the message (API key from .env)
    A-->>F: Reply text
    F-->>R: 200 {"reply": "..."}
    R-->>U: Show the reply, scroll to the newest message
```

## Step 5: Sequence diagram 2, error flow (AI too slow)

```mermaid
---
title: "AskBuddy - Sequence diagram 2, error flow: AI too slow (ERR-03, US-03)"
---
sequenceDiagram
    autonumber
    actor U as User
    participant R as React
    participant F as FastAPI
    participant A as AI service (OpenRouter)

    U->>R: Click Send
    R-->>U: Show "thinking...", disable Send
    R->>F: POST /api/chat {"message": "..."}
    F->>A: Send the message (API key from .env)
    Note over F,A: No answer within 30 seconds
    F->>F: Log the problem
    F-->>R: 503 {"detail": "AI service timed out"}
    R-->>U: Show "The chatbot is taking too long. Please try again." and a Try again button
    U->>R: Click Try again
    R->>F: POST /api/chat (same message again)
    Note over R,A: From here the flow continues as in the main flow
```
