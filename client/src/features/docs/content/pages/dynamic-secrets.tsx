import { Cmd, Note, type DocPage } from "../parts";
import { D } from "../link";

export const dynamicSecrets: DocPage = {
  slug: "dynamic-secrets",
  title: "Dynamic secrets",
  group: "Guides",
  summary:
    "A different, short-lived database login for each developer or request.",
  keywords:
    "dynamic lease ttl postgres database credentials temporary username password",
  body: () => (
    <>
      <p>
        Instead of sharing one database password, Vaultly can create a new
        database user on demand, give it to the caller, and delete it when its
        time is up. Every developer, job or request can have its own login, and
        nothing long-lived is left to leak.
      </p>
      <Note kind="warn">
        Only <b>PostgreSQL</b> is supported today.
      </Note>
      <h2>How it works</h2>
      <ol>
        <li>
          An admin adds a dynamic secret to a project environment, with an admin
          connection URL, the <code>GRANT</code> statements to apply, and a
          default and maximum time to live.
        </li>
        <li>
          Someone asks for a <b>lease</b>. Vaultly creates a PostgreSQL user
          with a random name and password and returns a ready-to-use connection
          URL. The password is shown once.
        </li>
        <li>
          When the time runs out, or an admin revokes the lease, Vaultly drops
          the user.
        </li>
      </ol>
      <p>
        Each lease is recorded in the <D to="audit-log">audit log</D>. Admins
        can list live leases and revoke any of them from the project's{" "}
        <em>Dynamic secrets</em> tab. Deleting the project or environment
        revokes its leases first.
      </p>
      <h2>Set one up</h2>
      <p>
        In the project, open <em>Dynamic secrets</em> and add one. Use a
        database account that can create roles (<code>CREATEROLE</code>). The
        admin URL is stored encrypted.
      </p>
      <Cmd>{`Name:         readonly-db
Environment:  development
Admin URL:    postgres://admin:***@db.internal:5432/app
Grants:       GRANT pg_read_all_data TO {{name}}
Default TTL:  60 min        Max TTL: 1440 min`}</Cmd>
      <h2>Ask for credentials</h2>
      <p>
        <b>From the dashboard</b>, a developer with access to that environment
        chooses <em>Generate</em> (30 per minute per user).{" "}
        <b>From an app or CI</b>, use a service token:
      </p>
      <Cmd>{`curl -X POST -H "Authorization: Bearer $VAULTLY_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"ttl_seconds":300}' \\
  "$VAULTLY_URL/api/v1/dynamic/readonly-db/lease"

# { "lease_id": "...", "username": "v_ab12cd", "password": "...",
#   "connection_url": "postgres://v_ab12cd:...@db.internal:5432/app",
#   "expires_at": "..." }`}</Cmd>
      <p>
        The machine endpoint is limited to 60 requests a minute per token. A
        lease lasts at least 60 seconds and never longer than the maximum time
        to live you set.
      </p>
      <h2>Good to know</h2>
      <ul>
        <li>
          Each lease creates a real database user, so very high request rates
          put load on that database. Keep time to live short but not tiny.
        </li>
        <li>
          Passwords for static secrets, such as a third-party API key, cannot be
          created per request. Store those as normal secrets and use{" "}
          <em>Rotate</em>.
        </li>
      </ul>
    </>
  ),
};
