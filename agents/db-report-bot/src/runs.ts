import "./tracing.ts";
import { randomUUID } from "node:crypto";
import { HumanMessage } from "@langchain/core/messages";
import {
  Command,
  INTERRUPT,
  MemorySaver,
  isInterrupted,
} from "@langchain/langgraph";
import { buildGraph, type ApprovalRequest, type Model } from "./graph.ts";
import { Logger, Redactor } from "./log.ts";
import type { QueryRunner, Row } from "./reports.ts";
import { CredentialBroker, type Grant } from "./vaultly.ts";

/** What the web app may see of a run. */
export interface RunView {
  id: string;
  status: "waiting" | "done" | "failed";
  question: string;
  request?: ApprovalRequest;
  answer?: string;
  report?: { name: string; rows: Row[]; login_deleted: boolean };
  error?: string;
}

interface Run {
  owner: string;
  view: RunView;
  broker: CredentialBroker;
  checkpointer: MemorySaver;
  advance: (input: any) => Promise<any>;
  busy: boolean;
  startedAt: number;
}

export class RunError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const KEEP_MS = 15 * 60_000;
const MAX_RUNS = 200;

/** Agent runs started from the web app. They live in memory: a restart forgets them. */
export class Runs {
  #runs = new Map<string, Run>();

  constructor(
    private deps: {
      vaultlyUrl: string;
      model: Model;
      query: QueryRunner;
      logsIn: (databaseUrl: string) => Promise<boolean>;
      write: (line: string) => void;
    },
  ) {}

  async start(owner: string, question: string): Promise<RunView> {
    this.#prune();
    if (this.#runs.size >= MAX_RUNS)
      throw new RunError(503, "Too many reports are running. Try again later");
    const { vaultlyUrl, model, query, write } = this.deps;
    const redactor = new Redactor();
    const broker = new CredentialBroker(vaultlyUrl, redactor, true);
    const checkpointer = new MemorySaver();
    const view: RunView = { id: randomUUID(), status: "waiting", question };
    const graph = buildGraph({
      model,
      broker,
      query,
      checkpointer,
      log: new Logger(write, redactor),
      obtain: async () => {}, // the token came with the approval: see resume
      onReport: (name, rows, login_deleted) =>
        (view.report = { name, rows, login_deleted }),
    });
    const config = { configurable: { thread_id: view.id }, recursionLimit: 16 };
    const run: Run = {
      owner,
      view,
      broker,
      checkpointer,
      busy: false,
      startedAt: Date.now(),
      advance: (input) => graph.invoke(input, config),
    };
    this.#runs.set(view.id, run);
    return this.#step(run, { messages: [new HumanMessage(question)] });
  }

  /** Continues after the human's answer. A yes comes with the token Vaultly made for it. */
  async resume(id: string, owner: string, grant?: Grant): Promise<RunView> {
    const run = this.#get(id, owner);
    if (run.view.status !== "waiting" || !run.view.request)
      throw new RunError(409, "This report is not waiting for an answer");
    if (grant) run.broker.accept(run.view.request.secretName, grant);
    // Only the yes or no enters the graph.
    return this.#step(
      run,
      new Command({ resume: { approved: grant !== undefined } }),
    );
  }

  /** Tries this run's old token and login again, to show that both are refused. */
  async reuse(id: string, owner: string) {
    const run = this.#get(id, owner);
    if (!run.view.report)
      throw new RunError(409, "This report has not used a token");
    return run.broker.replaySpent(this.deps.logsIn);
  }

  /** For the tests, which search it for credentials. */
  checkpointerOf(id: string) {
    return this.#runs.get(id)!.checkpointer;
  }

  async #step(run: Run, input: unknown): Promise<RunView> {
    if (run.busy) throw new RunError(409, "This report is already running");
    run.busy = true;
    const { view } = run;
    try {
      const state = await run.advance(input);
      if (isInterrupted<ApprovalRequest>(state)) {
        view.status = "waiting";
        view.request = state[INTERRUPT][0]!.value!;
      } else {
        view.status = "done";
        view.request = undefined;
        view.answer = state.messages.at(-1).text;
      }
    } catch (e: any) {
      view.status = "failed";
      view.request = undefined;
      view.error =
        e?.status === 429
          ? "The AI model is busy. Try again in a minute"
          : "The agent could not finish the report";
      this.deps.write(
        JSON.stringify({ event: "run_failed", id: view.id, name: e?.name, status: e?.status }) + "\n",
      );
    } finally {
      run.busy = false;
    }
    return view;
  }

  #get(id: string, owner: string): Run {
    const run = this.#runs.get(id);
    // the same answer for someone else's run as for none
    if (!run || run.owner !== owner) throw new RunError(404, "Report not found");
    return run;
  }

  #prune() {
    for (const [id, run] of this.#runs)
      if (!run.busy && Date.now() - run.startedAt > KEEP_MS)
        this.#runs.delete(id);
  }
}
