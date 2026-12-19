# Working with secrets

Secrets live in a project, inside an environment and a folder such as `/stripe` or `/database`.

## Versions and rollback

Every change to a secret creates a new version. To undo a change, open the secret's History and restore an older version. Restoring creates another new version, so history is never rewritten. History shows who changed a secret and when, without showing old values.

## Rotating a secret

Rotate replaces a secret's value with a new random value. Update the service that uses the value too, because Vaultly cannot change a third-party API key for you.

## Expiry dates

You can give a secret an expiry date. After that date the secret is no longer served to apps, and Vaultly records a `secret.expired` event. Secrets and tokens that expire soon appear under Needs attention on the overview.

## References

One secret can point at another, so a value is stored only once. `${DB_HOST}` means a secret in the same folder. `${/database/PASSWORD}` means a secret in another folder. `${prod:/database/PASSWORD}` means a secret in another environment. A service token can only follow references inside its own environment and folder.

## Import and export

Import takes the text of a `.env` file and creates or updates the secrets in it. Export downloads the current folder as `.env`, shell exports or JSON. Exports are recorded in the audit log.

## Tags and search

Add tags to group secrets. The search box looks across folders and environments, and returns only what you are allowed to read.
