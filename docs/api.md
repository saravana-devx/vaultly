# The REST API

All endpoints are under `/api` and return JSON with `success`, `message` and `data`. Send a token in the header `Authorization: Bearer TOKEN`. Service tokens (`vst_`) work only on the machine endpoints under `/api/v1`. Personal tokens (`vpt_`) work on the other endpoints and act as you.

## Reading and writing secrets from an app

Read secrets with `GET /api/v1/secrets?recursive=true&format=json`. The format can be `json`, `dotenv` or `shell`. Write one with `PUT /api/v1/secrets` and a JSON body with `path`, `key` and `value`. The token must allow writes. Expired secrets are left out.

## Rate limits

By default a user or token can make 600 requests a minute. Some actions have stricter limits, such as signing in, revealing and exporting secrets, and backups. Over the limit you get a 429 error with a `Retry-After` header that says how long to wait.

## Error codes

- 400: the input is invalid.
- 401: not signed in, or the token is wrong or expired.
- 403: your role or token does not allow this, or the IP address is not on the allowlist.
- 404: not found, or not in your workspace.
- 409: a conflict, such as a duplicate name.
- 429: too many requests.
