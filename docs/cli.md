# The Vaultly CLI

The CLI is one small program called `vaultly`. It uses a service token (starting with `vst_`) to fetch secrets and run apps with them. Personal tokens do not work with the CLI.

## How to install the CLI

There is no installer or package to download yet, so you build the CLI from the Vaultly source code. You need Go installed. From the repository folder, run `cd engine && go build -o vaultly ./cmd/vaultly`. Then move the `vaultly` file to a folder on your PATH, such as `/usr/local/bin`.

If you run Vaultly with Docker, the CLI is already inside the engine container. Use it with `docker compose exec engine vaultly pull`.

## Log in and link a folder

Run `vaultly login --url https://your-vaultly-host` and paste a service token when asked. The input is hidden. The token is stored in `~/.config/vaultly/credentials.json`, readable only by you. Use `--profile` to keep several tokens.

In your project folder, run `vaultly setup --path /app`. This writes a `.vaultly.json` file that names the profile and folder. It holds no secrets, so you can commit it.

## Commands

- `vaultly pull` prints the secrets. Add `--format dotenv`, `shell` or `json`. For example, `vaultly pull > .env` writes a .env file.
- `vaultly run -- npm start` starts a command with the secrets as environment variables. No .env file is needed.
- `vaultly set KEY VALUE` writes one secret. The token must allow writes.
- `vaultly whoami` shows the token's name, environment, folder and access.
- `vaultly logout` forgets a profile and clears the offline cache.

## Using the CLI in CI

In CI, skip login and setup. Set the environment variables `VAULTLY_URL` and `VAULTLY_TOKEN` instead. They override any stored profile. Prefer `vaultly run`, because no plain-text file is written. Add `--no-cache` where nothing should be written to disk.

## When the server is down

Each successful `pull` or `run` keeps an encrypted copy of what it fetched. If the server cannot be reached, the CLI uses that copy and says so. Copies older than 24 hours are ignored. Change this with `--max-age 2h`, or turn it off with `--no-cache`. The copy is never used when the server says the token is invalid or revoked.
