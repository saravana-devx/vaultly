# Giving an AI agent access to a secret

An agent token lets an AI agent's code use one secret, once, without the AI model seeing it. A person has to approve it first.

## How it works

1. The agent asks for access to a secret and gives a reason.
2. A person approves. They must be signed in, with at least the developer role in that environment. A personal token cannot approve.
3. Vaultly creates an agent token, starting with `vat_`. It covers one secret in one environment, lasts 2 minutes by default and 10 at most, and works once.
4. The agent's code, not the model, trades the token for the secret and uses it.

## Trying it in the app

Open AI agents in the sidebar and choose a report, such as Monthly revenue. The agent stops and asks to use a secret called `REPORTS_DB_URL`. The first time, an admin chooses Set up temporary logins, which adds a dynamic secret for a sample database. Choose Approve once and the report appears. Choose Try it again to see that the same token and the same password are both refused afterwards. The reports are only an example: the same approach works for any job where an AI needs a credential.

AI agents is in the sidebar only when the server runs the report agent and has a Groq key.

## Temporary logins

An agent token can stand for a dynamic secret instead of a stored one. Vaultly then creates a new PostgreSQL login when the agent uses the token, and deletes it as soon as the agent says it is done. If the agent crashes, the login stops working after about a minute. Even a stolen password is useless after that. With a stored secret, only the token stops working: the password itself stays valid until you rotate it.

## When a token is refused

A token is refused when it was already used, has expired, was revoked, or is used for a different secret or environment. Every approval, use, refusal and revocation is in the audit log, with the agent's name and the reason. Choose AI agents in the audit log's filter to see them.

## Stopping an agent

A token that has not been used yet can be revoked with `POST /api/agent-tokens/ID/revoke`. Once it is used or expired, it is already worthless. If the agent may have misused the secret itself, rotate the secret.

## References are not expanded

If a secret's value refers to another secret, such as `${DB_PASSWORD}`, the agent gets the text as it is stored. Only the approved secret is handed over.
