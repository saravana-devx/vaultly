import { Note, Table, type DocPage } from "../parts";

export const auditLog: DocPage = {
  slug: "audit-log",
  title: "Audit log",
  group: "Guides",
  summary: "A record of who did what, and when.",
  keywords: "audit events history log actions",
  body: () => (
    <>
      <p>
        Vaultly records sign-ins, secret reads and changes, token use,
        membership changes and more. Admins see the log under <em>Audit log</em>
        , newest first, and can filter it by type. The overview shows the latest
        events.
      </p>
      <p>
        Each entry has the time, who did it (a person or a token), what
        happened, the resource, the project and the IP address. Actor, resource
        and IP are stored encrypted. Events for a project that has since been
        deleted are shown as <em>Deleted project</em>.
      </p>
      <h2>Event types</h2>
      <Table
        head={["Group", "Events"]}
        rows={[
          [
            <b key="a">Sign-in</b>,
            <code key="a2">
              auth.login, auth.register, auth.mfa_enabled, auth.mfa_disabled,
              auth.mfa_recovery_regenerated, auth.passkey_added,
              auth.passkey_removed, auth.mfa_failed, auth.recovery_code_used
            </code>,
          ],
          [
            <b key="s">Secrets</b>,
            <code key="s2">
              secret.create, update, delete, read, rotate, rollback, import,
              export, fetch, expired, compare
            </code>,
          ],
          [
            <b key="c">Change requests</b>,
            <code key="c2">
              change.request, view, approve, reject, cancel;
              environment.protect, environment.unprotect
            </code>,
          ],
          [
            <b key="t">Tokens</b>,
            <code key="t2">token.create, token.revoke, token.denied</code>,
          ],
          [
            <b key="g">AI agents</b>,
            <code key="g2">agent.issue, use, done, deny, revoke</code>,
          ],
          [
            <b key="m">Members</b>,
            <code key="m2">
              member.add, remove, role_change, invite, invite_revoke, join,
              env_roles
            </code>,
          ],
          [
            <b key="p">Projects</b>,
            <code key="p2">
              project.create, project.delete, environment.create,
              environment.delete
            </code>,
          ],
          [
            <b key="w">Webhooks and integrations</b>,
            <code key="w2">
              webhook.create, update, delete, test; integration.create, delete,
              sync
            </code>,
          ],
          [
            <b key="d">Dynamic secrets</b>,
            <code key="d2">dynamic.create, delete, lease, revoke</code>,
          ],
          [
            <b key="o">Backups</b>,
            <code key="o2">org.backup, org.restore</code>,
          ],
          [<b key="l">Audit log</b>, <code key="l2">audit.search</code>],
        ]}
      />
      <h2>Ask in plain English</h2>
      <p>
        When the server has AI turned on, the top of the log has a question box:
        try <em>who revealed prod secrets last week?</em> Vaultly shows how it
        understood the question and lists the matching events. Name people by
        email address. Your question is sent to an AI provider; the log itself
        is not.
      </p>
      <Note>
        Revealing or exporting a value is itself an audit event, so the log
        shows not only who changed a secret but who looked at it.
      </Note>
    </>
  ),
};
