# Webhooks

A webhook sends a signed JSON message to a URL you choose when something happens in a project. For example, it can tell another system that a secret changed. Webhook messages never contain secret values.

## Creating a webhook

In the project, open Webhooks and choose Add webhook. Enter a name, the endpoint URL and the events. Use `*` for everything, `secret.*` for all secret events, or an exact name such as `secret.update`. Vaultly shows the signing secret once, so copy it right away. Send test sends a sample event.

## Checking the signature

Each message has the headers `X-Vaultly-Event`, `X-Vaultly-Delivery`, `X-Vaultly-Timestamp` and `X-Vaultly-Signature`. The signature is `v1=` followed by an HMAC-SHA256 of the timestamp, a dot and the raw body, made with the signing secret. Reject messages whose signature does not match or whose timestamp is too old.

## Failed deliveries

If your server fails or times out, Vaultly retries twice more, after about 1 and 5 seconds. The Deliveries view shows each attempt and its result. Webhooks to private or local addresses are blocked.
