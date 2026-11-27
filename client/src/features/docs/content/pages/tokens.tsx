import { Note, Table, type DocPage } from "../parts";
import { D } from "../link";

export const tokens: DocPage = {
  slug: "tokens",
  title: "Tokens",
  group: "Concepts",
  summary: "Service tokens for machines and personal tokens for scripts.",
  keywords: "service token personal token vst vpt ip allowlist cidr api key ci",
  body: () => (
    <>
      <p>
        Apps, CI jobs and scripts authenticate with tokens instead of a
        password. A token is shown once when you create it, and Vaultly keeps
        only a hash of it, so a lost token cannot be recovered. Create a new one
        instead.
      </p>
      <h2>Service tokens</h2>
      <p>
        For machines. Create them inside a project (<em>Service tokens</em>).
        They start with <code>vst_</code>.
      </p>
      <ul>
        <li>
          <b>Scoped.</b> Limited to one environment and one folder, and
          everything below it.
        </li>
        <li>
          <b>Read-only by default.</b> Allow writes only when a job needs to
          save a secret.
        </li>
        <li>
          <b>Expiry.</b> Set a number of days, and Vaultly warns before it runs
          out.
        </li>
        <li>
          <b>IP allowlist.</b> Optionally accept requests only from given
          addresses or ranges. A request from anywhere else gets{" "}
          <code>403</code> and an audit event, <code>token.denied</code>.
        </li>
      </ul>
      <h2>Personal tokens</h2>
      <p>
        For your own scripts. Create them in <em>Settings</em>. They start with{" "}
        <code>vpt_</code>, act as you, and have your roles, including your
        per-environment access. A personal token cannot create or delete tokens.
      </p>
      <h2>Which one to use</h2>
      <Table
        head={["Use case", "Token"]}
        rows={[
          [
            "A deployed app, CI job or container",
            <>Service token, one per app and environment</>,
          ],
          ["A script you run yourself against the API", "Personal token"],
          [
            "Giving each developer their own database login",
            <>
              <D to="dynamic-secrets">Dynamic secrets</D>
            </>,
          ],
        ]}
      />
      <Note kind="tip">
        Create one token per app and environment. If one leaks, you revoke just
        that one, and the audit log shows exactly which token was used.
      </Note>
    </>
  ),
};
