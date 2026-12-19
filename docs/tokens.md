# Service tokens and personal tokens

Apps, CI jobs and scripts use tokens instead of a password. A token is shown once when you create it. Vaultly keeps only a hash of it, so a lost token cannot be recovered. Create a new one instead.

## Service tokens

Service tokens are for machines: deployed apps, CI jobs and containers. They start with `vst_`. An admin creates them inside a project, under Service tokens.

- Each one is limited to one environment and one folder, and everything below that folder.
- They are read-only unless you allow writes.
- You can set an expiry in days. Vaultly warns before the token runs out.
- You can set an IP allowlist. Requests from any other address get a 403 error and are recorded in the audit log.

## Personal tokens

Personal tokens are for your own scripts that call the API. They start with `vpt_`. Create them in Settings. A personal token acts as you and has your roles. It cannot create or delete tokens.

## Checking whether a token is valid

To check a service token, run `vaultly whoami` with it. It shows the token's name, environment, folder and access, or an error if the token is invalid, expired or revoked. Never paste a token into a chat or a question. If you did, revoke it and create a new one.
