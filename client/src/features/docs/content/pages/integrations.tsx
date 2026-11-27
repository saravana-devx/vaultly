import { Cmd, Note, Table, type DocPage } from "../parts";
import { D } from "../link";

export const integrations: DocPage = {
  slug: "integrations",
  title: "Integrations and webhooks",
  group: "Guides",
  summary:
    "Sync secrets to GitHub, Vercel and Railway, and send events to your own URL.",
  keywords: "github actions vercel railway sync webhook signature hmac events",
  body: () => (
    <>
      <h2>Sync to other platforms</h2>
      <p>
        An integration copies the secrets of one environment and folder to
        another service, either when you press <em>Sync</em> or automatically
        whenever a secret changes (<em>auto-sync</em>).
      </p>
      <Table
        head={["Platform", "What it needs"]}
        rows={[
          [
            <b key="g">GitHub Actions</b>,
            "A personal access token with repo scope (or Actions secrets: write), the repository as owner/name, and optionally a GitHub environment.",
          ],
          [
            <b key="v">Vercel</b>,
            "An access token and the project ID or name. Optionally a team ID and the targets, such as production and preview.",
          ],
          [
            <b key="r">Railway</b>,
            "An API token, the project ID and environment ID, and optionally a service ID.",
          ],
        ]}
      />
      <Note>
        Integrations push additions and updates only. Deleting a secret in
        Vaultly does not delete it at the destination. The platform tokens you
        enter are stored encrypted.
      </Note>
      <h2>Webhooks</h2>
      <p>
        A webhook posts a signed JSON message to a URL you choose whenever
        matching events happen in a project. Choose the events with patterns:{" "}
        <code>*</code> for everything, <code>secret.*</code> for all secret
        events, or an exact name such as <code>secret.update</code>. The full
        list of names is in the <D to="audit-log">audit log</D> page.
      </p>
      <p>
        The message describes what happened. It{" "}
        <b>never contains secret values</b>.
      </p>
      <Cmd>{`POST https://your-app.example.com/hooks/vaultly
X-Vaultly-Event:     secret.update
X-Vaultly-Delivery:  7f1c...            (unique id, safe for de-duplication)
X-Vaultly-Timestamp: 1767225600
X-Vaultly-Signature: v1=3b9f...

{ "id": "7f1c...", "event": "secret.update", "created_at": "...",
  "project": "payments-api", "actor": "lily@vaultly.dev", "resource": "/stripe/API_KEY" }`}</Cmd>
      <h2>Verify the signature</h2>
      <p>
        When you create a webhook, Vaultly shows its signing secret once. The
        signature is an HMAC-SHA256 of the timestamp, a dot and the raw body.
        Reject messages whose signature does not match, and ones whose timestamp
        is too old.
      </p>
      <Cmd>{`import crypto from 'node:crypto'

function verify(secret, timestamp, rawBody, header) {
  const expected = 'v1=' + crypto.createHmac('sha256', secret)
    .update(timestamp + '.' + rawBody).digest('hex')
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(header))
}`}</Cmd>
      <h2>Delivery and limits</h2>
      <ul>
        <li>
          If your server fails or times out, Vaultly retries twice more, after
          about 1 and 5 seconds.
        </li>
        <li>
          The <em>Deliveries</em> view shows each attempt and its result.{" "}
          <em>Send test</em> sends a sample event.
        </li>
        <li>
          Webhooks to private or local addresses are blocked, so a webhook
          cannot be used to reach your internal network.
        </li>
      </ul>
    </>
  ),
};
