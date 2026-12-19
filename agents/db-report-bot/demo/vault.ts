// The demo's housekeeping in Vaultly, done as the human:
//   put     store REPORTS_DB_URL (from the environment) where the agent expects it
//   audit   print what Vaultly recorded since DEMO_STARTED
//   delete  remove the secret again
import { SECRETS, env } from "../src/config.ts";
import { HumanSession } from "../src/vaultly.ts";

const NAME = "REPORTS_DB_URL";
const at = SECRETS[NAME]!;
const human = await HumanSession.login(
  env("VAULTLY_URL", "http://localhost:8080"),
  env("VAULTLY_EMAIL"),
  env("VAULTLY_PASSWORD"),
  async () => {
    throw new Error("the demo needs an account without two-factor sign-in");
  },
);
const pid = await human.projectId(at.project);

switch (process.argv[2]) {
  case "put":
    await human.call("PUT", `/projects/${pid}/secrets`, {
      env: at.environment,
      path: at.path,
      key: NAME,
      value: env(NAME),
      comment: "Demo: read-only login for the report agent",
    });
    break;
  case "delete":
    await human.call("DELETE", `/projects/${pid}/secrets/${await human.secretId(NAME)}`);
    break;
  case "audit": {
    const { org_id } = await human.call("GET", `/projects/${pid}`);
    const since = Date.parse(env("DEMO_STARTED"));
    let events: any[] = [];
    // Events go through Kafka, so the last one can take a few seconds.
    for (let i = 0; i < 30 && !events.some((e) => e.action === "agent.deny"); i++) {
      if (i > 0) await new Promise((r) => setTimeout(r, 1000));
      const page = await human.call("GET", `/orgs/${org_id}/audit?kind=agent&project_id=${pid}`);
      events = page.events.filter((e: any) => Date.parse(e.at) >= since).reverse();
    }
    for (const e of events)
      console.log(`  ${e.at.slice(11, 19)}  ${e.action.padEnd(12)} ${e.actor.padEnd(24)} ${e.metadata.agent_name}  reason: ${e.metadata.reason}`);
    const want = ["agent.issue", "agent.use", "agent.deny"];
    if (!want.every((a) => events.some((e) => e.action === a))) {
      console.error("  some events are missing");
      process.exitCode = 1;
    }
    break;
  }
  default:
    throw new Error("use: put | audit | delete");
}
