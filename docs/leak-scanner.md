# The leak scanner

The leak scanner finds passwords, keys and tokens that were left in a file, so you can remove them before you commit or share it. Open Leak scanner in the sidebar, paste some text or choose a file, and choose Scan. The limit is 200 KB at a time.

## What it finds

- High: private keys, AWS keys, GitHub, Slack, Google and AI provider keys, Stripe live keys, Vaultly tokens, and database URLs with a password.
- Medium: JSON Web Tokens, and random-looking values with a name like PASSWORD, SECRET, TOKEN or API_KEY.
- Low: weak passwords such as `password=changeme123`, and database URLs that point to localhost.

Each finding shows the line, a masked preview with at most the first 4 characters, and what to do.

## What to do when it finds something

If the file was already shared or committed, treat the secret as leaked. Deleting the line is not enough, because git history keeps it. Create a new secret, revoke the old one, and keep the new one in Vaultly.

## Is my file stored?

No. The text is checked in memory. It is not stored, logged or sent to an AI. If the server has AI summaries turned on, the AI gets only the types and number of findings.

## Checking before every commit

The command line tool `vaultly-scan` runs on your own machine. Build it with `cd engine && go build -o vaultly-scan ./cmd/vaultly-scan`. Run `vaultly-scan .env` to check files, or `vaultly-scan -staged` to check what git is about to commit. To run it before every commit, put `exec vaultly-scan -staged` in the file `.git/hooks/pre-commit` after the line `#!/bin/sh`, and make that file executable. A high-severity finding stops the commit.

## When a finding is wrong

No scanner is perfect. If a value is not a secret, add the comment `vaultly-scan:ignore` to that line. Vaultly tells you how many lines were skipped. A clean result does not prove that there are no secrets.
