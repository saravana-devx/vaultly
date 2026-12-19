# Getting started with Vaultly

Vaultly keeps a team's secrets in one place: API keys, database passwords and `.env` files. Secrets are stored encrypted, given to apps and CI through tokens that reach only what they need, and every access is recorded.

## First steps

1. Create a workspace by signing up. You become its admin.
2. Create a project. Each project gets its own encryption key and three environments: development, staging and production.
3. Add secrets one by one, or choose Import and paste a `.env` file.
4. In the project, open Service tokens, pick an environment and a folder, and create a token. Copy it right away, because it is shown once.
5. Use the token from your app or CI with the Vaultly CLI: `vaultly run -- node server.js`.

On an empty workspace, the overview has a Load sample data button. It creates a sample project with made-up secrets so you can look around first.

## Ways to use Vaultly

You can use the web app, the command line tool (CLI) or the REST API.
