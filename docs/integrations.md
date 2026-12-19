# Syncing secrets to GitHub, Vercel and Railway

An integration copies the secrets of one environment and folder to another platform. It runs when you press Sync, or automatically when a secret changes if auto-sync is on.

## What each platform needs

- GitHub Actions: a personal access token with repo scope, the repository as owner/name, and optionally a GitHub environment.
- Vercel: an access token and the project ID or name. Optionally a team ID and targets such as production and preview.
- Railway: an API token, the project ID and the environment ID, and optionally a service ID.

## Limits

Integrations only add and update. Deleting a secret in Vaultly does not delete it on the other platform, so delete it there yourself. The platform tokens you enter are stored encrypted. Other platforms are not supported today.
