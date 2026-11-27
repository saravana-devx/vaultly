import { Table, type DocPage } from "../parts";

export const secrets: DocPage = {
  slug: "secrets",
  title: "Projects and secrets",
  group: "Concepts",
  summary: "Environments, folders, versions, references and expiry.",
  keywords:
    "environments folders versions rollback rotate expiry references tags import export env file",
  body: () => (
    <>
      <h2>Projects and environments</h2>
      <p>
        A project is one application or service. It starts with development,
        staging and production, and admins can add more. Each environment holds
        the same keys with different values. Every project has its own
        encryption key.
      </p>
      <h2>Folders</h2>
      <p>
        Secrets live in folders such as <code>/stripe</code> or{" "}
        <code>/database</code>, so a service receives only what it needs. A
        token scoped to <code>/stripe</code> can never read{" "}
        <code>/database</code>.
      </p>
      <h2>Versions and rollback</h2>
      <p>
        Every change creates a new version. Restoring an old version creates
        another new one, so history is never rewritten. The <em>History</em>{" "}
        view shows who changed a secret and when, without showing old values.
      </p>
      <h2>Rotation and expiry</h2>
      <p>
        <b>Rotate</b> replaces a secret with a fresh random value. You can also
        give a secret an <b>expiry date</b>: after it, the secret is no longer
        served, and Vaultly records a <code>secret.expired</code> event.
        Expiring secrets and tokens appear under <em>Needs attention</em> on the
        overview.
      </p>
      <h2>References</h2>
      <p>One secret can point at another, so a value is stored once.</p>
      <Table
        head={["Write", "Means"]}
        rows={[
          [<code key="1">{"${DB_HOST}"}</code>, "A secret in the same folder."],
          [
            <code key="2">{"${/database/PASSWORD}"}</code>,
            "A secret in another folder.",
          ],
          [
            <code key="3">{"${prod:/database/PASSWORD}"}</code>,
            "A secret in another environment.",
          ],
        ]}
      />
      <p>
        References are resolved when secrets are fetched or exported. A service
        token can only follow references inside its own environment and folder.
        Circular references are handled safely.
      </p>
      <h2>Tags and search</h2>
      <p>
        Add tags to group secrets, and use the search box to look across folders
        and environments. Search only returns what you are allowed to read.
      </p>
      <h2>Import and export</h2>
      <p>
        <em>Import</em> takes the text of a <code>.env</code> file and creates
        or updates the secrets in it. <em>Export</em> downloads the current
        folder as <code>.env</code>, shell exports or JSON. Exports are audited
        and rate limited.
      </p>
      <h2>Comparing environments</h2>
      <p>
        The <em>Compare</em> tab lines up environments key by key and shows
        which keys are <b>missing</b> somewhere and which have{" "}
        <b>different values</b>, the drift that usually breaks a deploy. Values
        are compared on the server and never sent: environments with the same
        letter have the same value. It only includes environments you can read.
      </p>
      <h2>Protected environments and approvals</h2>
      <p>
        An admin can mark an environment as <b>protected</b> in the project's{" "}
        <em>Settings</em>. After that, when a developer saves or deletes a
        secret there, Vaultly opens a <b>change request</b> instead of changing
        it. Apps keep getting the old value until someone else approves.
      </p>
      <ul>
        <li>
          Requests are listed under <em>Changes</em>. A reviewer sees the
          current and proposed values side by side and can approve, with an
          optional note, or reject.
        </li>
        <li>
          You can't approve your own change. Approving needs write access to
          that environment. The author can cancel a request while it is open.
        </li>
        <li>
          If the secret changed after the request was opened, the request is
          marked <b>stale</b> and can't be applied, so a newer value is never
          overwritten by accident.
        </li>
        <li>
          An applied change gets a normal new version under the author's name,
          and the usual audit events and webhooks fire.
        </li>
        <li>
          Admins write directly. Rotate, restore and import are turned off for
          developers on a protected environment, since each value has to be
          reviewed.
        </li>
      </ul>
    </>
  ),
};
