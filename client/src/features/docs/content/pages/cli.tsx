import { Cmd, Note, Table, type DocPage } from "../parts";

export const cli: DocPage = {
  slug: "cli",
  title: "CLI",
  group: "Reference",
  summary:
    "Log in once, link a folder, and run apps with their secrets, even offline.",
  keywords:
    "command line vaultly login setup pull run set whoami offline cache",
  body: () => (
    <>
      <p>
        One small binary that talks to the machine API with a service token.
      </p>
      <Cmd>{`cd engine && go build -o vaultly ./cmd/vaultly
# or, with the Docker setup:  docker compose exec engine vaultly pull`}</Cmd>
      <h2>Log in and link a folder</h2>
      <Cmd>{`vaultly login --url https://your-vaultly-host   # paste the token; input is hidden
vaultly setup --path /app                         # in your project folder
vaultly whoami                                     # check the scope and where settings come from`}</Cmd>
      <p>
        <code>login</code> checks the token and stores it in{" "}
        <code>~/.config/vaultly/credentials.json</code>, readable only by you.
        Use <code>--profile</code> to keep several tokens. <code>setup</code>{" "}
        writes a <code>.vaultly.json</code> that names the profile and folder.
        It holds no secrets, so you can commit it, and every teammate logs in
        with their own token.
      </p>
      <p>
        In CI, skip both and set <code>VAULTLY_URL</code> and{" "}
        <code>VAULTLY_TOKEN</code>. They override any stored profile.
      </p>
      <h2>Commands</h2>
      <Table
        head={["Command", "What it does"]}
        rows={[
          [
            <code key="1">vaultly pull [--format dotenv|shell|json]</code>,
            "Print the secrets of the token's environment, folders included.",
          ],
          [
            <code key="2">vaultly run -- cmd</code>,
            <>
              Start <code>cmd</code> with the secrets as environment variables.
            </>,
          ],
          [
            <code key="3">vaultly set KEY VALUE</code>,
            "Write one secret. The token must allow writes.",
          ],
          [
            <code key="4">vaultly whoami</code>,
            "Show the token's name, environment, folder and access.",
          ],
          [
            <code key="5">vaultly logout</code>,
            "Forget a profile and clear the offline cache.",
          ],
        ]}
      />
      <p>
        All of them take <code>--path /p</code> and <code>--profile name</code>.
        The folder defaults to the one in <code>.vaultly.json</code>, then to
        the token's own, and a token can never read outside its scope.
      </p>
      <h2>When the server is down</h2>
      <p>
        Each successful <code>pull</code> or <code>run</code> keeps an encrypted
        copy of what it fetched. If the server can't be reached, or answers with
        a server error, the CLI uses that copy and says so, so a deploy or a
        laptop on a train still starts.
      </p>
      <ul>
        <li>
          The copy is encrypted with a key derived from the token. Copied
          anywhere without the token, it can't be read.
        </li>
        <li>
          It is <b>never</b> used when the server says the token is invalid,
          revoked or out of scope. A revoked token stops working at once, and
          its copy is deleted.
        </li>
        <li>
          Copies older than 24 hours are ignored. Change this with{" "}
          <code>--max-age 2h</code>, or turn it off with{" "}
          <code>--max-age 0</code> or <code>--no-cache</code>.
        </li>
      </ul>
      <h2>Examples</h2>
      <Cmd>{`vaultly pull > .env                       # .env file
vaultly pull --format shell | source /dev/stdin
vaultly run -- npm start                   # no .env file needed`}</Cmd>
      <Note kind="tip">
        Prefer <code>vaultly run</code> in CI and containers. The secrets go
        straight into that process and no plain-text file is written. Add{" "}
        <code>--no-cache</code> where nothing should be written to disk at all.
      </Note>
    </>
  ),
};
