import { Cmd, Table, type DocPage } from "../parts";
import { D } from "../link";

export const selfHosting: DocPage = {
  slug: "self-hosting",
  title: "Self-hosting",
  group: "Operations",
  summary: "Run Vaultly yourself, configure it and keep it backed up.",
  keywords:
    "docker install deploy server configuration env variables backup restore production https troubleshooting",
  body: () => (
    <>
      <p>
        The hosted workspace and your own server run the same code. You need
        Docker with Compose v2 and nothing else.
      </p>
      <h2>Run it</h2>
      <Cmd>{`git clone https://github.com/saravana-devx/vaultly.git
git clone https://github.com/saravana-devx/Distributed-rate-limiter.git   # next to it
cd vaultly
cp .env.example .env      # set JWT_SECRET (openssl rand -hex 32)
make up                   # docker compose up -d --build`}</Cmd>
      <Table
        head={["Address", "What"]}
        rows={[
          [<code key="1">http://localhost:3000</code>, "The app."],
          [
            <code key="2">http://localhost:8080</code>,
            "The API (health check at /healthz).",
          ],
          [
            <code key="3">http://localhost:8025</code>,
            "Mailpit, which catches the emails Vaultly sends, such as invitations.",
          ],
          [
            <code key="4">http://localhost:8200</code>,
            "The OpenBao key service.",
          ],
        ]}
      />
      <p>
        <code>make down</code> stops everything and keeps your data.{" "}
        <code>make logs s=engine</code> follows one service, and{" "}
        <code>make help</code> lists every command. Never run{" "}
        <code>docker compose down -v</code> unless you want to delete all data.
      </p>
      <h2>What runs</h2>
      <p>
        Ten containers: the web app and the engine; PostgreSQL for data; Redis
        for rate-limit counters; Kafka for audit events; OpenBao and a helper
        that sets it up and unseals it; the separate rate-limiter service and
        its own database; and Mailpit.
      </p>
      <h2>Configuration</h2>
      <p>
        Settings live in <code>.env</code>. Every value has a default except the
        secrets.
      </p>
      <Table
        head={["Setting", "Meaning"]}
        rows={[
          [
            <code key="1">JWT_SECRET</code>,
            <>
              Signs sessions. Required, 32 or more characters.{" "}
              <code>openssl rand -hex 32</code>
            </>,
          ],
          [
            <code key="2">KEY_PROVIDER</code>,
            <>
              <code>openbao</code> (default) or <code>local</code>. See{" "}
              <D to="security">Security</D>.
            </>,
          ],
          [
            <code key="3">MASTER_KEY</code>,
            <>
              Root key for <code>local</code> mode. Optional with OpenBao.
            </>,
          ],
          [
            <code key="4">APP_URL</code>,
            "The public address of the app. Used in invitation links.",
          ],
          [
            <code key="5">CORS_ORIGINS</code>,
            "Browser origins allowed to call the API.",
          ],
          [
            <code key="6">
              SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
            </code>,
            "Outgoing email. Defaults to Mailpit in development.",
          ],
          [
            <code key="7">POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB</code>,
            "The main database.",
          ],
          [
            <code key="8">APP_PORT, API_PORT, …</code>,
            "Ports published on your machine.",
          ],
          [
            <code key="9">WEBHOOK_ALLOW_PRIVATE</code>,
            <>
              Lets webhooks call private addresses. <b>Development only</b>;
              leave it unset in production.
            </>,
          ],
        ]}
      />
      <h2>On a server</h2>
      <p>
        Use <code>docker-compose.prod.yml</code> (<code>make prod-up</code>). It
        puts Caddy in front, which gets an HTTPS certificate automatically, and
        only ports 80 and 443 are public. Put your domain and the generated
        secrets in <code>.env</code> (the repository's{" "}
        <code>deploy/env.prod.example</code> shows which). Use auto-unseal for
        OpenBao rather than the development setup.
      </p>
      <h2>Backups</h2>
      <ul>
        <li>
          <b>Whole server:</b> <code>make backup</code> saves a database dump
          and an OpenBao snapshot. Set <code>BACKUP_PASSPHRASE</code> to encrypt
          it. Both parts are needed to restore.
        </li>
        <li>
          <b>One workspace:</b> admins can download an encrypted backup from{" "}
          <em>Settings</em> and restore it later. It is sealed with your
          passphrase, and restoring needs the same root key. Tokens, webhooks
          and integration credentials are deliberately left out.
        </li>
      </ul>
      <h2>Troubleshooting</h2>
      <Table
        head={["Problem", "Try"]}
        rows={[
          [
            "A port is already in use",
            "Stop the program using it, or change the port in .env.",
          ],
          [
            "Containers are not healthy yet",
            <>
              Wait a minute, then run <code key="1">docker compose ps</code>.
              The first build is slow.
            </>,
          ],
          [
            "One service keeps failing",
            <>
              Read its logs: <code key="2">docker compose logs engine</code>.
            </>,
          ],
          [
            "Every secret fails to decrypt",
            "The root key does not match the data: the OpenBao volumes or MASTER_KEY changed.",
          ],
        ]}
      />
    </>
  ),
};
