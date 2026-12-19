# How secret reveal works

Vaultly lists secrets without their values. To see a value, you reveal that one secret. Only then does the server decrypt it and send it to your browser.

## What happens when you reveal a secret

1. Vaultly checks that you have at least the viewer role in that environment.
2. If your account has a passkey, the web app asks you to confirm it is you. One confirmation lasts 5 minutes. Accounts without a passkey skip this step.
3. The server decrypts the value with the project's own encryption key and returns it.
4. Vaultly writes a `secret.read` entry to the audit log with who revealed the secret, which one, in which environment, and when. The value itself is never written to the log.

## Limits

Reveals are limited to 60 per minute for each user. Exporting a folder is a separate action with a stricter limit, and it is audited too.

## How values are stored

Values are encrypted with AES-256-GCM, using a separate key for each project. A copy of the database alone shows only encrypted data.

## The docs assistant cannot reveal secrets

The docs assistant answers from these documentation pages only. It cannot read, reveal or change a secret. Do not paste a secret value into a question, because questions are sent to an outside AI provider.
