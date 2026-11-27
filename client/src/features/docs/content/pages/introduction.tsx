import { type DocPage } from "../parts";
import { D } from "../link";

export const introduction: DocPage = {
  slug: "introduction",
  title: "Introduction",
  group: "Getting started",
  summary: "What Vaultly is and what it gives you.",
  keywords: "overview about what is vaultly",
  body: () => (
    <>
      <p>
        Vaultly keeps your team's secrets in one place: API keys, database
        passwords and <code>.env</code> files. They are stored encrypted, handed
        to apps and CI through tokens that can reach only what they need, and
        every access is recorded.
      </p>
      <h2>What you can do</h2>
      <ul>
        <li>
          <b>Store secrets per environment.</b> A project has development,
          staging and production (or your own), with folders and a full version
          history.
        </li>
        <li>
          <b>Give each app its own access.</b> Service tokens are limited to one
          environment and folder, with an optional expiry and IP allowlist.
        </li>
        <li>
          <b>Issue a different database login to every developer or request.</b>{" "}
          <D to="dynamic-secrets">Dynamic secrets</D> create short-lived
          PostgreSQL users that disappear on their own.
        </li>
        <li>
          <b>Control who sees what.</b> Roles for the workspace, plus an
          override for each environment.
        </li>
        <li>
          <b>See what happened.</b> An <D to="audit-log">audit log</D> of
          sign-ins, reads, writes and token use, and{" "}
          <D to="integrations">webhooks</D> to send events elsewhere.
        </li>
        <li>
          <b>Run it yourself.</b> One command starts everything with Docker. See{" "}
          <D to="self-hosting">Self-hosting</D>.
        </li>
      </ul>
      <h2>How it fits together</h2>
      <p>
        You use the web app, the <D to="cli">CLI</D> or the <D to="api">API</D>.
        They all talk to the Vaultly engine, which stores only ciphertext in
        PostgreSQL. The keys that protect that ciphertext live in OpenBao, a
        separate key service. Redis counts requests for rate limits, and audit
        events travel through Kafka. The <D to="security">Security</D> page
        explains the encryption in detail.
      </p>
      <h2>Where to go next</h2>
      <p>
        New here? Start with the <D to="quickstart">Quickstart</D>. Setting up a
        team? Read <D to="workspaces-access">Workspaces and access</D>.
        Connecting an app? Read <D to="tokens">Tokens</D> and the{" "}
        <D to="cli">CLI</D>.
      </p>
    </>
  ),
};
