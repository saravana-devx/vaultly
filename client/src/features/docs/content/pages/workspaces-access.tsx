import { Note, Table, type DocPage } from "../parts";

export const workspacesAccess: DocPage = {
  slug: "workspaces-access",
  title: "Workspaces and access",
  group: "Concepts",
  summary: "Roles, per-environment access and invitations.",
  keywords: "roles admin developer viewer members invite permissions team",
  body: () => (
    <>
      <p>
        A workspace is your team. Everything belongs to one workspace, and each
        member has a role in it.
      </p>
      <h2>Roles</h2>
      <Table
        head={["Role", "Can do"]}
        rows={[
          [
            <b key="a">Admin</b>,
            "Everything: create and delete projects, manage members and tokens, read the audit log, back up and restore.",
          ],
          [
            <b key="d">Developer</b>,
            "Read and write secrets in the environments they can access.",
          ],
          [<b key="v">Viewer</b>, "Read secrets only."],
        ]}
      />
      <p>
        The last admin cannot be demoted or removed, so a workspace can never be
        left without one.
      </p>
      <h2>Access per environment</h2>
      <p>
        An admin can override a member's role for a single environment, for
        example <em>developer</em> in development and <em>no access</em> to
        production. The choices are <code>inherit</code> (use the workspace
        role), <code>none</code>, <code>viewer</code> and <code>developer</code>
        . Overrides match the environment name, so one setting covers every
        project that has a <code>prod</code> environment.
      </p>
      <Note>
        A person with no access to an environment cannot see its secrets, and
        search never returns them.
      </Note>
      <h2>Inviting people</h2>
      <p>
        In <em>Members</em>, choose <em>Invite member</em>, enter an email
        address and a role, and optionally set per-environment access. Vaultly
        emails a link and also shows it to you so you can share it directly. The
        link works once, for that email address, for 7 days. You can revoke a
        pending invitation at any time.
      </p>
      <p>
        Someone who already has an account signs in and accepts. Someone new
        creates an account from the same link.
      </p>
      <h2>Two-factor sign-in</h2>
      <p>
        In <em>Settings</em>, anyone can turn on two-factor sign-in. Scan the QR
        code with an authenticator app (1Password, Google Authenticator, Authy…)
        and confirm with a code. From then on, signing in asks for a 6-digit
        code after the password.
      </p>
      <ul>
        <li>
          <b>Recovery codes.</b> Turning it on shows 10 one-time codes. Each one
          signs you in once if you lose your phone. You can create a new set at
          any time, which cancels the old one.
        </li>
        <li>
          <b>Codes can't be reused.</b> A code that was accepted once is refused
          afterwards, even inside its 30-second window. After 5 wrong codes, you
          must enter your password again.
        </li>
        <li>
          <b>Turning it off</b> needs your password and a current code, so a
          stolen session alone can't remove it. Personal tokens can't change
          these settings.
        </li>
      </ul>
    </>
  ),
};
