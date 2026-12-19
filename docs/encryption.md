# How Vaultly encrypts secrets

Vaultly encrypts every secret value with AES-256-GCM before storing it. Each project has its own encryption key. A copy of the database alone shows only encrypted data.

## Where the keys are kept

The project keys are protected by a root key in OpenBao, a separate key service. The root key never leaves OpenBao, and OpenBao never sees a secret value. A simple install can run without OpenBao and use a `MASTER_KEY` setting instead, but OpenBao is safer for production.

If the root key is lost, every secret becomes unreadable and cannot be recovered, so back it up.

## What else is encrypted

Emails, names, secret key names and comments, webhook URLs and the people and IP addresses in the audit log are encrypted too. Project, environment and folder names, tags and token names stay readable, so do not put secrets in them. Passwords are hashed with bcrypt, and tokens are stored only as hashes.

## Limits

Vaultly is not end-to-end encrypted: the running server can read the secrets it serves. Single sign-on (SSO) is not available.
