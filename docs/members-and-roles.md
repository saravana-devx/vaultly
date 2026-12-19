# Members, roles and invitations

A workspace is your team. Every member has a role in it.

## Roles

- Admin: can do everything, including creating and deleting projects, managing members and tokens, reading the audit log, and backups.
- Developer: can read and write secrets in the environments they can access.
- Viewer: can only read secrets.

The last admin cannot be demoted or removed, so a workspace always has one.

## Access to a single environment

An admin can override a member's role for one environment. The choices are inherit, none, viewer and developer. For example, someone can be a developer in development and have no access to production. The override matches the environment name, so it covers every project with that environment.

## Inviting someone

An admin opens Members, chooses Invite member, and enters an email address and a role. Vaultly emails a link and also shows it, so you can share it directly. The link works once, for that email address, for 7 days. You can revoke a pending invitation at any time.
