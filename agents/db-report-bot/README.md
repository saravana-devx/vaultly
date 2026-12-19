# db-report-bot

An AI agent that uses a database password **without the model ever seeing it**. It is a LangGraph.js agent with a Groq model; the password lives in Vaultly.

**In the web app:** open *AI agents*. The engine shows you the request, makes the token when you approve, and passes it to the agent service (`src/server.ts`). The browser never gets the token, and the agent never gets your session.

**In a terminal:**

```bash
sh demo/run.sh          # from this folder; asks you to approve
sh demo/run.sh --yes    # approves by itself
```

It needs Docker, Node 22+, the Vaultly dev stack with demo data (`make demo`), and `GROQ_API_KEY` in the repository's `.env`. It starts a throwaway Postgres on port 55440 and removes it, and the demo secret, at the end. That is the same secret the web app uses, so the app will offer to add its sample login again.

## What happens

```mermaid
sequenceDiagram
    actor Human
    participant Model as LLM (Groq)
    participant Agent as Agent code
    participant Vaultly
    participant DB as Reports DB

    Human->>Agent: "Monthly revenue report"
    Agent->>Model: question + tool list
    Model->>Agent: request_access(REPORTS_DB_URL, reason)
    Note over Agent: interrupt(): the graph pauses
    Agent->>Human: approve?
    Human->>Agent: yes
    Agent->>Vaultly: POST /agent-tokens (human's session)
    Vaultly-->>Agent: token: one secret, one use, 2 minutes
    Note over Agent: kept in a private field, not in graph state
    Agent->>Model: {"granted": true}
    Model->>Agent: run_report(monthly_revenue)
    Agent->>Vaultly: GET /agent/secret (agent token)
    Vaultly-->>Agent: secret, and the token is now spent
    Agent->>DB: fixed read-only query
    DB-->>Agent: rows
    Agent->>Model: rows only
    Model->>Agent: summary
    Agent->>Human: summary
    Agent->>Vaultly: the same token again
    Vaultly-->>Agent: 401 already used (audited)
```

## A login that exists only for the report

In the web app the token stands for a dynamic secret. Vaultly makes a new PostgreSQL role when the token is used, and deletes it when the agent calls `POST /agent/done`. If that call never comes, the role expires within a minute and Vaultly removes it. So a copied password is as useless afterwards as the token. The terminal demo uses a stored password in a throwaway database instead.

## Why the model can't leak it

- **It never gets it.** `request_access` returns `{"granted": true}` or `false`, and `run_report` returns rows. The token and the secret exist only inside `CredentialBroker` (`src/vaultly.ts`), never in messages or graph state.
- **It can't ask for anything else.** Secrets and reports are allowlists (`src/config.ts`, `src/reports.ts`), and the SQL is fixed.
- **Errors are trimmed.** A database error can quote the connection string, so its text goes neither to the model nor to the log.
- **LangSmith is off,** even if the environment turns it on (`src/tracing.ts`).
- **Logs are masked as a backup.** The tests require that the mask never has anything to do.

`npm test` runs the real graph with a scripted model, then searches every prompt, all saved graph state and the log for the secret, its password, the token and the human's session.

## Limits

- The agent's process holds the secret while a report runs, so someone who controls that process can read it and use it until the report ends.
- To show that they are dead, the web app version keeps the spent token and the deleted login in memory for 15 minutes.
- In the terminal version the human approves in the agent's own process, so their session is there too. The web app version keeps them apart.
- The agent service trusts the engine to have checked the user. Never publish its port.
- Runs from the web app live in memory for 15 minutes, and a restart forgets them.
- The report rows do go to the model provider.
