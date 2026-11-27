import { Cmd, Table, type DocPage } from "../parts";

export const api: DocPage = {
  slug: "api",
  title: "REST API",
  group: "Reference",
  summary: "The endpoints for apps and scripts, with auth, limits and errors.",
  keywords:
    "api endpoints curl rest authentication rate limit status codes json",
  body: () => (
    <>
      <p>
        All endpoints are under <code>/api</code> and return JSON in one shape.
        The web app uses the same API.
      </p>
      <Cmd>{`{ "success": true,  "message": "Secrets exported", "data": { ... } }
{ "success": false, "message": "Secret not found" }`}</Cmd>
      <p>
        The exceptions are plain-text outputs (<code>format=dotenv</code> or{" "}
        <code>shell</code>) and file downloads.
      </p>
      <h2>Authentication</h2>
      <Table
        head={["Who", "Header"]}
        rows={[
          [
            "A machine (service token)",
            <code key="1">Authorization: Bearer vst_…</code>,
          ],
          [
            "A script acting as you (personal token)",
            <code key="2">Authorization: Bearer vpt_…</code>,
          ],
          [
            "The web app",
            "A session: a short-lived access token and a rotating refresh cookie.",
          ],
        ]}
      />
      <p>
        Service tokens work only on the machine endpoints under{" "}
        <code>/api/v1</code>.
      </p>
      <h2>Machine endpoints</h2>
      <Cmd>{`# read secrets
curl -H "Authorization: Bearer $VAULTLY_TOKEN" \\
  "$VAULTLY_URL/api/v1/secrets?recursive=true&format=json"

# write a secret (token must allow writes)
curl -X PUT -H "Authorization: Bearer $VAULTLY_TOKEN" -H "Content-Type: application/json" \\
  -d '{"path":"/","key":"API_KEY","value":"s3cret","comment":"payments"}' \\
  "$VAULTLY_URL/api/v1/secrets"

# short-lived database credentials
curl -X POST -H "Authorization: Bearer $VAULTLY_TOKEN" -H "Content-Type: application/json" \\
  -d '{"ttl_seconds":300}' "$VAULTLY_URL/api/v1/dynamic/readonly-db/lease"`}</Cmd>
      <p>
        Reading accepts <code>path</code>, <code>recursive</code>,{" "}
        <code>resolve</code> (expand references, default true) and{" "}
        <code>format</code> (<code>json</code>, <code>dotenv</code>,{" "}
        <code>shell</code>). Expired secrets are left out.
      </p>
      <h2>Common user endpoints</h2>
      <p>
        These need a personal token or a session. <code>:pid</code> is a project
        ID and <code>:org</code> a workspace ID.
      </p>
      <Table
        head={["Endpoint", "Purpose"]}
        rows={[
          [
            <code key="1">GET /orgs</code>,
            "Your workspaces and your role in each.",
          ],
          [
            <code key="2">GET|POST /orgs/:org/projects</code>,
            "List or create projects (admin).",
          ],
          [
            <code key="3">GET /projects/:pid/secrets?env=&path=/</code>,
            "List one folder. Values are not included.",
          ],
          [
            <code key="4">PUT /projects/:pid/secrets</code>,
            "Create or update a secret. This creates a new version.",
          ],
          [
            <code key="5">GET /projects/:pid/secrets/:sid</code>,
            "Reveal one value. Audited.",
          ],
          [
            <code key="6">POST /projects/:pid/secrets/:sid/rotate</code>,
            "Replace the value with a random one.",
          ],
          [
            <code key="7">POST /projects/:pid/secrets/:sid/rollback</code>,
            "Restore an earlier version.",
          ],
          [
            <code key="8">GET /projects/:pid/secrets/export</code>,
            "Export as dotenv, shell or JSON.",
          ],
          [
            <code key="9">POST /projects/:pid/tokens</code>,
            "Create a service token (admin). Shown once.",
          ],
          [
            <code key="10">GET /orgs/:org/audit</code>,
            "The audit log (admin), paged. Filter with kind=, project_id= and before=.",
          ],
        ]}
      />
      <h2>Rate limits</h2>
      <p>
        Every response carries <code>X-RateLimit-Limit</code>,{" "}
        <code>X-RateLimit-Remaining</code> and <code>X-RateLimit-Reset</code>.
        By default a token or user may make 600 requests a minute, and some
        routes are stricter (sign-in, revealing and exporting secrets, backups).
        When you hit a limit you get <code>429</code> and a{" "}
        <code>Retry-After</code> header.
      </p>
      <h2>Status codes</h2>
      <Table
        head={["Code", "Meaning"]}
        rows={[
          [
            <code key="1">400</code>,
            "Invalid input. The response lists the fields that failed.",
          ],
          [
            <code key="2">401</code>,
            "Not signed in, or the token is wrong or expired.",
          ],
          [
            <code key="3">403</code>,
            "Your role or token scope is too low, or the IP is not allowed.",
          ],
          [
            <code key="4">404</code>,
            "Not found, or not in your workspace. Existence is not revealed.",
          ],
          [
            <code key="5">409</code>,
            "Conflict, such as a duplicate or the last admin.",
          ],
          [<code key="6">429</code>, "Rate limited. Wait for Retry-After."],
        ]}
      />
    </>
  ),
};
