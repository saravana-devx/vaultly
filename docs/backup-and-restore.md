# Backup and restore

## Backing up one workspace

An admin opens Settings, goes to Backup and restore, enters a passphrase of at least 12 characters, and downloads an encrypted `.vbk` file. It holds every project, environment, secret and version, still encrypted. Service tokens, webhooks and integration credentials are left out on purpose, so you create those again after a restore.

## Restoring a workspace

In the same place, choose the `.vbk` file and enter its passphrase. Existing projects are never overwritten. Restoring needs the same root key the backup was made with: the OpenBao data, or `MASTER_KEY` if you run without OpenBao. A lost passphrase cannot be recovered.

## Backing up a whole server

If you host Vaultly yourself, run `make backup` on the server. It saves a database dump and a snapshot of the OpenBao key service. Set `BACKUP_PASSPHRASE` to encrypt it. You need both parts to restore.
