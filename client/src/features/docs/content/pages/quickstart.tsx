import { Link } from "react-router-dom";
import { Cmd, Note, type DocPage } from "../parts";
import { D } from "../link";

export const quickstart: DocPage = {
  slug: "quickstart",
  title: "Quickstart",
  group: "Getting started",
  summary: "From zero to an app running with secrets in about five minutes.",
  keywords: "start begin first steps setup token pull",
  body: () => (
    <>
      <ol>
        <li>
          <b>Create a workspace.</b> <Link to="/register">Sign up</Link>, or{" "}
          <D to="self-hosting">run it yourself</D>. You get a workspace and
          become its admin.
        </li>
        <li>
          <b>Create a project.</b> Each project gets its own encryption key and
          three environments: development, staging and production.
        </li>
        <li>
          <b>Add secrets.</b> Add them one by one, or choose <em>Import</em> and
          paste a <code>.env</code> file.
        </li>
        <li>
          <b>Create a service token.</b> In the project, open{" "}
          <em>Service tokens</em> and pick an environment and a folder. Copy the
          token now. It is shown once.
        </li>
        <li>
          <b>Use it from your app or CI.</b>
        </li>
      </ol>
      <Cmd>{`export VAULTLY_URL=https://your-vaultly-host
export VAULTLY_TOKEN=vst_xxxxxxxxxxxx

vaultly pull > .env              # write a .env file
vaultly run -- node server.js    # or inject the secrets into one process`}</Cmd>
      <Note kind="tip">
        On an empty workspace, the overview has a <em>Load sample data</em>{" "}
        button. It creates a sample project with a few made-up secrets so you
        can look around first.
      </Note>
      <h2>Next</h2>
      <p>
        Learn how <D to="secrets">secrets and environments</D> work, or restrict
        access with <D to="workspaces-access">roles</D>.
      </p>
    </>
  ),
};
