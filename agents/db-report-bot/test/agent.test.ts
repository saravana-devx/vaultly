import "../src/tracing.ts";
import assert from "node:assert/strict";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, test } from "node:test";
import { inspect } from "node:util";
import {
  AIMessage,
  HumanMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import { awaitAllCallbacks } from "@langchain/core/callbacks/promises";
import {
  Command,
  INTERRUPT,
  MemorySaver,
  isInterrupted,
} from "@langchain/langgraph";
import { buildGraph } from "../src/graph.ts";
import { Logger, Redactor } from "../src/log.ts";
import { Runs } from "../src/runs.ts";
import { createAgentServer } from "../src/server.ts";
import { totalsOf, type QueryRunner } from "../src/reports.ts";
import { dumpState } from "../src/state.ts";
import { CredentialBroker, HumanSession, issueToken } from "../src/vaultly.ts";

const PASSWORD = "S3cr3t-Pa55w0rd-9f8e7d";
const SECRET = `postgres://report_reader:${PASSWORD}@db.internal:5432/reports`;
const TOKEN = "vat_" + "Zx9".repeat(14);
const SESSION = "session-jwt-of-the-human";
const ROWS = [{ month: "2026-11", orders: 42, revenue: 1234.5 }];

// A stand-in for Vaultly with the same routes and single-use rule.
const vault = { issued: 0, used: false, temporary: false, loginLives: false, issueStatus: 201, bodies: [] as any[] };
const bodyOf = async (req: IncomingMessage) => {
  let s = "";
  for await (const c of req) s += c;
  return s ? JSON.parse(s) : undefined;
};
const server = createServer(async (req, res) => {
  const url = new URL(req.url!, "http://x");
  const body = await bodyOf(req);
  const send = (status: number, data: unknown, message = "") => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: status < 300, message, data }));
  };
  const route = `${req.method} ${url.pathname.replace(/^\/api/, "")}`;
  const bearer = req.headers.authorization;
  if (route === "POST /auth/login") return send(200, { access_token: SESSION });
  if (route === "GET /agent/secret") {
    if (bearer !== `Bearer ${TOKEN}` || vault.used)
      return send(401, undefined, "Agent token was already used");
    const asked = url.searchParams;
    if (vault.temporary ? asked.get("dynamic_id") !== "d1" : asked.get("secret_id") !== "s1")
      return send(403, undefined, "Agent token does not cover this secret");
    vault.used = true;
    vault.loginLives = vault.temporary;
    return send(200, { key: "REPORTS_DB_URL", value: SECRET, temporary: vault.temporary });
  }
  if (route === "POST /agent/done") {
    if (bearer !== `Bearer ${TOKEN}` || !vault.used) return send(401, undefined, "Invalid agent token");
    const ended = vault.loginLives;
    vault.loginLives = false;
    return send(200, { ended });
  }
  if (bearer !== `Bearer ${SESSION}`) return send(401, undefined, "Unauthorized");
  if (route === "GET /orgs") return send(200, [{ id: "o1" }]);
  if (route === "GET /orgs/o1/projects")
    return send(200, [{ id: "p1", name: "payments-api" }]);
  if (route === "GET /projects/p1/secrets")
    return send(200, { secrets: [{ id: "s1", key: "REPORTS_DB_URL" }] });
  if (route === "POST /agent-tokens") {
    vault.issued++;
    vault.bodies.push(body);
    return vault.issueStatus === 201
      ? send(201, { id: "t1", token: TOKEN })
      : send(vault.issueStatus, undefined, "requires developer role");
  }
  send(404, undefined, "not found");
});
// Anything LangSmith would receive ends up here.
let traces = 0;
const langsmith = createServer((_, res) => {
  traces++;
  res.end("{}");
});
const port = (s: typeof server) => (s.address() as AddressInfo).port;

before(async () => {
  await Promise.all(
    [server, langsmith].map(
      (s) => new Promise<void>((done) => s.listen(0, "127.0.0.1", done)),
    ),
  );
});
after(() => {
  for (const s of [server, langsmith]) {
    s.close();
    s.closeAllConnections();
  }
});
beforeEach(() => {
  Object.assign(vault, { issued: 0, used: false, temporary: false, loginLives: false, issueStatus: 201, bodies: [] });
});

const call = (name: string, args: object) =>
  new AIMessage({
    content: "",
    tool_calls: [{ name, args, id: `c${Math.random()}`, type: "tool_call" }],
  });
// fresh messages every time: the graph merges messages that share an id
const ASK = () =>
  call("request_access", {
    secretName: "REPORTS_DB_URL",
    reason: "monthly revenue report",
  });
const REPORT = () => call("run_report", { reportName: "monthly_revenue" });

/** Runs the real graph against a scripted model, and keeps everything it saw, stored and logged. */
async function run(
  script: AIMessage[],
  { approved = true, query }: { approved?: boolean; query?: QueryRunner } = {},
) {
  const redactor = new Redactor();
  const lines: string[] = [];
  const session = await HumanSession.login(
    `http://127.0.0.1:${port(server)}`,
    "lily@example.com",
    "login-password",
    async () => "",
    redactor,
  );
  const broker = new CredentialBroker(session.base, redactor, true);
  const seen: string[] = []; // every message the model was sent
  const usedUrls: string[] = [];
  const checkpointer = new MemorySaver();
  const replies = [...script];
  const graph = buildGraph({
    model: {
      async invoke(messages: BaseMessage[]) {
        seen.push(JSON.stringify(messages));
        return replies.shift() ?? new AIMessage("done");
      },
    },
    broker,
    obtain: async (name, reason) =>
      broker.accept(name, await issueToken(session, name, reason)),
    query:
      query ??
      (async (url) => {
        usedUrls.push(url);
        return ROWS;
      }),
    log: new Logger((l) => lines.push(l), redactor),
    checkpointer,
  });
  const config = { configurable: { thread_id: "t" }, recursionLimit: 16 };
  const asked: unknown[] = [];
  let state = await graph.invoke({ messages: [new HumanMessage("report please")] }, config);
  while (isInterrupted(state)) {
    asked.push(state[INTERRUPT][0]!.value);
    state = await graph.invoke(new Command({ resume: { approved } }), config);
  }
  const results = state.messages
    .filter((m) => m.getType() === "tool")
    .map((m) => JSON.parse(m.text));
  return {
    results, asked, usedUrls, broker, redactor,
    prompts: seen.join("\n"),
    log: lines.join(""),
    state: dumpState(checkpointer) + JSON.stringify(state) + inspect({ state, broker, session }, { depth: 20, showHidden: true }),
    answer: state.messages.at(-1)!.text,
  };
}

/** The point of this demo: no prompt, saved state or log line holds a credential. */
function assertNoLeak(r: Awaited<ReturnType<typeof run>>) {
  for (const [place, text] of Object.entries({ prompts: r.prompts, log: r.log, state: r.state }))
    for (const [what, value] of Object.entries({ secret: SECRET, password: PASSWORD, token: TOKEN, session: SESSION, login: "login-password" }))
      assert.ok(!text.includes(value), `the ${what} is in the ${place}`);
  assert.equal(r.redactor.hits, 0, "the redactor had to step in");
}

test("the report runs with the secret, and the secret appears nowhere", async () => {
  const r = await run([ASK(), REPORT(), new AIMessage("November: 42 orders, 1234.50.")]);
  assert.deepEqual(r.results, [{ granted: true }, { rows: ROWS, totals: { orders: 42, revenue: 1234.5 } }]);
  assert.deepEqual(r.usedUrls, [SECRET], "the tool code must really get the secret");
  assert.deepEqual(r.asked, [{ secretName: "REPORTS_DB_URL", environment: "dev", path: "/agents", reason: "monthly revenue report" }]);
  assert.equal(r.answer, "November: 42 orders, 1234.50.");
  assert.equal(vault.issued, 1);
  assert.deepEqual(vault.bodies[0], { agent_name: "db-report-bot", secret_id: "s1", environment: "dev", reason: "monthly revenue report" });
  // the places searched below do hold the run, so an empty dump can't pass the test
  for (const text of [r.prompts, r.log, r.state]) assert.match(text, /REPORTS_DB_URL/);
  assert.match(r.state, /1234\.5/);
  assertNoLeak(r);
  assert.deepEqual(await r.broker.replaySpent(async () => true), { token: USED }, "a stored secret has no login to try");
});

test("a human's no means no token", async () => {
  const r = await run([ASK(), REPORT()], { approved: false });
  assert.deepEqual(r.results[0], { granted: false });
  assert.match(r.results[1].error, /No access/);
  assert.equal(vault.issued, 0);
  assert.equal(r.usedUrls.length, 0);
  assertNoLeak(r);
});

test("a secret off the allowlist is refused without asking the human", async () => {
  for (const secretName of ["STRIPE_SECRET_KEY", "__proto__", "constructor"]) {
    const r = await run([call("request_access", { secretName, reason: "please" })]);
    assert.deepEqual(r.results, [{ granted: false }]);
    assert.equal(r.asked.length, 0);
    assert.equal(vault.issued, 0);
  }
});

test("only known reports and tools run", async () => {
  const r = await run([ASK(), call("run_report", { reportName: "SELECT * FROM users" }), call("read_secret", {}), call("toString", {})]);
  assert.deepEqual(r.results.slice(1), [{ error: "Unknown report" }, { error: "Unknown tool" }, { error: "Unknown tool" }]);
  assert.equal(r.usedUrls.length, 0);
});

test("one approval runs one report", async () => {
  const r = await run([ASK(), REPORT(), REPORT()]);
  assert.match(r.results[2].error, /No access/);
  assert.equal(r.usedUrls.length, 1);
});

test("two calls in one turn run only the first", async () => {
  const both = new AIMessage({ content: "", tool_calls: [...ASK().tool_calls!, ...REPORT().tool_calls!] });
  const r = await run([both]);
  assert.deepEqual(r.results, [{ granted: true }, { error: "Call one tool at a time" }]);
  assert.equal(vault.issued, 1);
});

test("Vaultly refusing the human is just 'not granted'", async () => {
  vault.issueStatus = 403;
  const r = await run([ASK()]);
  assert.deepEqual(r.results, [{ granted: false }]);
  assert.match(r.log, /requires developer role/);
});

test("a database error that quotes the connection string stays out", async () => {
  const r = await run([ASK(), REPORT()], {
    query: async (url) => {
      throw new Error(`could not connect to ${url}`);
    },
  });
  assert.deepEqual(r.results[1], { error: "Report failed: the database query failed" });
  assertNoLeak(r);
});

/** The agent as the web app uses it, over HTTP, with a scripted model. */
async function serve(script: AIMessage[], query: QueryRunner = async () => ROWS) {
  const prompts: string[] = [];
  const lines: string[] = [];
  const bodies: string[] = [];
  const runs = new Runs({
    vaultlyUrl: `http://127.0.0.1:${port(server)}`,
    write: (l) => lines.push(l),
    // the old login works exactly as long as Vaultly has not deleted it
    logsIn: async (url) => url === SECRET && vault.loginLives,
    query,
    model: {
      async invoke(messages) {
        prompts.push(JSON.stringify(messages));
        return script.shift() ?? new AIMessage("done");
      },
    },
  });
  const http = createAgentServer(runs);
  await new Promise<void>((done) => http.listen(0, "127.0.0.1", done));
  return {
    runs, lines, prompts, bodies,
    close: () => http.close(),
    async post(path: string, body: unknown) {
      const res = await fetch(`http://127.0.0.1:${port(http)}${path}`, { method: "POST", body: JSON.stringify(body) });
      const text = await res.text();
      bodies.push(text);
      return { status: res.status, body: JSON.parse(text) };
    },
  };
}
const USED = { refused: true, detail: "401 Agent token was already used" };
const GRANT = { token: TOKEN, secretId: "s1", environment: "dev" };

test("from the web app: ask, approve, report, refused reuse, and no credential in any answer", async () => {
  const s = await serve([ASK(), REPORT(), new AIMessage("November: 42 orders.")]);
  try {
    const started = await s.post("/runs", { owner: "lily", question: "monthly revenue please" });
    assert.equal(started.body.status, "waiting");
    assert.deepEqual(started.body.request, { secretName: "REPORTS_DB_URL", environment: "dev", path: "/agents", reason: "monthly revenue report" });
    const id = started.body.id;
    assert.equal((await s.post(`/runs/${id}/reuse`, { owner: "lily" })).status, 409);

    // someone else can neither see nor approve it
    assert.equal((await s.post(`/runs/${id}/resume`, { owner: "mallory", grant: GRANT })).status, 404);

    const done = await s.post(`/runs/${id}/resume`, { owner: "lily", grant: GRANT });
    assert.equal(done.body.status, "done");
    assert.equal(done.body.answer, "November: 42 orders.");
    assert.deepEqual(done.body.report, { name: "monthly_revenue", rows: ROWS, login_deleted: false });
    assert.equal((await s.post(`/runs/${id}/resume`, { owner: "lily", grant: GRANT })).status, 409);
    assert.deepEqual((await s.post(`/runs/${id}/reuse`, { owner: "lily" })).body, { token: USED });

    const everything = { prompts: s.prompts, log: s.lines, answers: s.bodies, state: [dumpState(s.runs.checkpointerOf(id))] };
    for (const [place, texts] of Object.entries(everything)) {
      assert.ok(texts.length > 0, `nothing to search in the ${place}`);
      for (const value of [SECRET, PASSWORD, TOKEN]) assert.ok(!texts.join().includes(value), `a credential is in the ${place}`);
    }
  } finally {
    s.close();
  }
});

test("a login made for the report is deleted right after it, also when the report fails", async () => {
  const LOGIN = { token: TOKEN, dynamicId: "d1", secretId: "", environment: "dev" };
  vault.temporary = true;
  let livedDuringQuery = false;
  const s = await serve([ASK(), REPORT()], async () => {
    livedDuringQuery = vault.loginLives;
    return ROWS;
  });
  const start = (x: typeof s) => x.post("/runs", { owner: "lily", question: "report please" });
  const { id } = (await start(s)).body;
  const done = (await s.post(`/runs/${id}/resume`, { owner: "lily", grant: LOGIN })).body;
  assert.ok(livedDuringQuery, "the login must work while the report runs");
  assert.equal(vault.loginLives, false);
  assert.equal(done.report.login_deleted, true);
  assert.deepEqual((await s.post(`/runs/${id}/reuse`, { owner: "lily" })).body, {
    token: USED,
    login: { refused: true, detail: "The database does not know this login any more" },
  });
  const everything = [...s.prompts, ...s.lines, ...s.bodies, dumpState(s.runs.checkpointerOf(id))].join();
  for (const value of [SECRET, PASSWORD, TOKEN]) assert.ok(!everything.includes(value));
  assert.equal((await s.post(`/runs/${id}/resume`, { owner: "lily", grant: { ...LOGIN, secretId: "s1" } })).status, 400);
  s.close();

  vault.used = false;
  const bad = await serve([ASK(), REPORT()], async () => {
    throw new Error("query failed");
  });
  const other = (await start(bad)).body.id;
  await bad.post(`/runs/${other}/resume`, { owner: "lily", grant: LOGIN });
  assert.ok(vault.used, "the login was made");
  assert.equal(vault.loginLives, false, "and deleted, although the query failed");
  bad.close();
});

test("from the web app: no, bad input, and a model that is busy", async () => {
  const no = await serve([ASK(), new AIMessage("Access was not granted.")]);
  const { id } = (await no.post("/runs", { owner: "lily", question: "report please" })).body;
  const answer = (await no.post(`/runs/${id}/resume`, { owner: "lily" })).body;
  assert.equal(answer.status, "done");
  assert.equal(answer.report, undefined);
  assert.equal((await no.post("/runs", { owner: "lily", question: "x" })).status, 400);
  assert.equal((await no.post("/runs/nope/resume", { owner: "lily" })).status, 404);
  no.close();

  const busy = await serve([]);
  (busy.runs as any).deps.model.invoke = async () => {
    throw Object.assign(new Error("slow down"), { status: 429 });
  };
  const failed = (await busy.post("/runs", { owner: "lily", question: "report please" })).body;
  assert.equal(failed.status, "failed");
  assert.match(failed.error, /busy/);
  busy.close();
});

test("LangSmith gets nothing, even when the environment turns tracing on", async () => {
  const on = { LANGSMITH_TRACING: "true", LANGCHAIN_TRACING_V2: "true", LANGSMITH_API_KEY: "test",
    LANGSMITH_ENDPOINT: `http://127.0.0.1:${port(langsmith)}` };
  const keep = { ...process.env };
  try {
    // Without our switch these settings do send traces, so the silence below means something.
    Object.assign(process.env, on);
    await run([ASK(), REPORT()]);
    for (let i = 0; i < 200 && traces === 0; i++) await new Promise((r) => setTimeout(r, 50));
    assert.ok(traces > 0, "tracing never worked, so this test proves nothing");
    await awaitAllCallbacks();

    Object.assign(process.env, on);
    await import(`../src/tracing.ts?again=${Date.now()}`); // what a fresh start does first
    vault.used = false;
    const before = traces;
    await run([ASK(), REPORT()]);
    await awaitAllCallbacks(); // waits until LangSmith's queue is empty
    assert.equal(traces, before);
  } finally {
    process.env = keep;
  }
});

test("totals are added up in code", () => {
  const rows = [{ month: "2026-10", orders: 2, revenue: 0.1 }, { month: "2026-11", orders: 3, revenue: 0.2 }];
  assert.deepEqual(totalsOf(rows), { orders: 5, revenue: 0.3 });
  assert.deepEqual(totalsOf([]), {});
});

test("the redactor masks what it is given, and token shapes it was never told about", () => {
  const r = new Redactor();
  r.add(SECRET);
  assert.equal(r.clean(`a ${SECRET} b ${PASSWORD} c ${TOKEN}`), "a [redacted] b [redacted] c [redacted]");
  assert.equal(r.hits, 1);
  assert.equal(r.clean("nothing here"), "nothing here");
  assert.equal(r.hits, 1);
});
