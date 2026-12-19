import "./tracing.ts";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { HumanMessage } from "@langchain/core/messages";
import {
  Command,
  INTERRUPT,
  MemorySaver,
  isInterrupted,
} from "@langchain/langgraph";
import { AGENT_NAME, env } from "./config.ts";
import { buildGraph, type ApprovalRequest } from "./graph.ts";
import { Logger, Redactor } from "./log.ts";
import { groqModel } from "./model.ts";
import { logsIn, queryPostgres } from "./reports.ts";
import { dumpState } from "./state.ts";
import { CredentialBroker, HumanSession, issueToken } from "./vaultly.ts";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    yes: { type: "boolean" }, // approve without asking (for scripts)
    "show-reuse": { type: "boolean" }, // afterwards, try the spent token again
  },
});

const redactor = new Redactor();
const say = (text: string) => console.log(redactor.clean(text));
// The model writes the reason: don't let it send control codes to the terminal.
const printable = (s: string) => s.replace(/[\p{Cc}\p{Cf}]/gu, " ");

async function prompt(question: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

async function approve(r: ApprovalRequest): Promise<boolean> {
  say(`\n  ${AGENT_NAME} asks to use a secret, once, for up to 2 minutes`);
  say(`    secret:      ${r.secretName}`);
  say(`    environment: ${r.environment}`);
  say(`    reason:      ${printable(r.reason)}\n`);
  if (flags.yes) {
    say("  Approve? [y/N] y (--yes)");
    return true;
  }
  return /^y(es)?$/i.test(await prompt("  Approve? [y/N] "));
}

async function main() {
  mkdirSync("out", { recursive: true });
  writeFileSync("out/agent.log", "");
  const log = new Logger((l) => appendFileSync("out/agent.log", l), redactor);
  const session = await HumanSession.login(
    env("VAULTLY_URL", "http://localhost:8080"),
    env("VAULTLY_EMAIL"),
    env("VAULTLY_PASSWORD"),
    () => prompt("  Authenticator code: "),
    redactor,
  );
  const broker = new CredentialBroker(
    session.base,
    redactor,
    flags["show-reuse"],
  );
  const checkpointer = new MemorySaver();
  const graph = buildGraph({
    model: groqModel(),
    broker,
    obtain: async (name, reason) =>
      broker.accept(name, await issueToken(session, name, reason)),
    query: queryPostgres,
    log,
    checkpointer,
  });

  const question =
    positionals.join(" ") || "Give me the monthly revenue report.";
  say(`You:   ${question}`);
  const config = { configurable: { thread_id: "demo" }, recursionLimit: 16 };
  let state = await graph.invoke(
    { messages: [new HumanMessage(question)] },
    config,
  );
  while (isInterrupted<ApprovalRequest>(state)) {
    const approved = await approve(state[INTERRUPT][0]!.value!);
    // Only the yes or no goes back into the graph, never the token it leads to.
    state = await graph.invoke(new Command({ resume: { approved } }), config);
  }
  say(`\nAgent: ${state.messages.at(-1)!.text}`);

  let ok = true;
  if (flags["show-reuse"]) {
    const { refused, detail } = (await broker.replaySpent(logsIn)).token;
    say(`\nSame token again: ${refused ? "DENIED" : "ACCEPTED"} (${detail})`);
    log.event("reuse_attempt", { refused, detail });
    ok = refused;
  }

  // Written as it is, without the redactor, so the checks look at what was really stored.
  writeFileSync("out/graph-state.json", dumpState(checkpointer));
  if (redactor.hits > 0) {
    console.error(`A credential reached the output ${redactor.hits} times`);
    ok = false;
  }
  process.exitCode = ok ? 0 : 1;
}

main().catch((e) => {
  console.error(redactor.clean(`db-report-bot: ${e?.message ?? e}`));
  process.exitCode = 1;
});
