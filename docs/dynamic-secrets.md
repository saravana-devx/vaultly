# Dynamic secrets

A dynamic secret creates a new, short-lived database login each time someone asks for one, and deletes it when its time is up. Every developer or job gets its own login, so there is no shared password to leak. Only PostgreSQL is supported today.

## Setting one up

An admin opens Dynamic secrets in the project and adds one. It needs an admin connection URL for a database account that can create roles, the GRANT statements to apply, and a default and maximum time to live. The admin URL is stored encrypted.

## Getting a login

In the dashboard, a developer with access to the environment chooses Generate. An app or CI job calls `POST /api/v1/dynamic/NAME/lease` with a service token. The answer contains a username, a password and a connection URL. The password is shown once.

## When it ends

A lease lasts at least 60 seconds and never longer than the maximum you set. When it expires, or an admin revokes it, Vaultly removes the database user. Deleting the project or environment revokes its leases first.
