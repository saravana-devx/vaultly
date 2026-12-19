# Rotating a service token

A service token lets an app, CI job or container read secrets without a password. It starts with `vst_` and is limited to one environment and one folder of a project.

Vaultly shows a token once, when you create it, and keeps only a hash of it. There is no button that changes an existing token, so rotating means creating a new token and revoking the old one. You need to be an admin of the workspace.

## Steps

1. Open the project and go to Service tokens.
2. Create a new token with the same environment, folder and write access as the old one. Set an expiry if you want one, and an IP allowlist if the old token had one.
3. Copy the new token right away. It will not be shown again.
4. Update the app or CI job to use the new token, then restart or redeploy it.
5. Check that the app can still fetch its secrets.
6. Revoke the old token. It stops working immediately.

Create the new token before revoking the old one, so the app is never left without a working token.

## If a token leaked

Revoke it first, even if that briefly breaks the app, then create a new one. Next, rotate the secrets the token could read, because someone may already have copied them. The audit log shows which token was used and when.

Use one token per app and environment. If one leaks, you only have to replace that one.
