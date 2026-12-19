// The agent as a service for the web app. Only the Vaultly engine may reach it: the engine has already
// checked who the user is, and sends their id as "owner". Never publish this port.
import "./tracing.ts";
import { createServer, type IncomingMessage } from "node:http";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import { env } from "./config.ts";
import { groqModel } from "./model.ts";
import { logsIn, queryPostgres } from "./reports.ts";
import { RunError, Runs } from "./runs.ts";

const startBody = z.object({
  owner: z.string().min(1),
  question: z.string().trim().min(3).max(300),
});
const resumeBody = z.object({
  owner: z.string().min(1),
  grant: z
    .object({
      token: z.string().min(1),
      environment: z.string().min(1),
      secretId: z.string().optional(),
      dynamicId: z.string().optional(),
    })
    .refine((g) => !g.secretId !== !g.dynamicId, "one of the two ids")
    .optional(),
});
const reuseBody = z.object({ owner: z.string().min(1) });

async function read(req: IncomingMessage): Promise<unknown> {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10_000) throw new RunError(413, "Request too large");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new RunError(400, "Invalid request body");
  }
}

/** runs is undefined when there is no model to run. */
export function createAgentServer(runs: Runs | undefined) {
  const handle = async (req: IncomingMessage): Promise<unknown> => {
    const path = new URL(req.url ?? "/", "http://agent").pathname;
    if (req.method === "GET" && path === "/health") return { ready: !!runs };
    if (!runs) throw new RunError(503, "GROQ_API_KEY is not set");
    const [, root, id, action] = path.split("/");
    if (req.method === "POST" && root === "runs") {
      if (!id) {
        const b = startBody.parse(await read(req));
        return runs.start(b.owner, b.question);
      }
      if (action === "resume") {
        const b = resumeBody.parse(await read(req));
        return runs.resume(id, b.owner, b.grant);
      }
      if (action === "reuse")
        return runs.reuse(id, reuseBody.parse(await read(req)).owner);
    }
    throw new RunError(404, "Not found");
  };
  return createServer(async (req, res) => {
    let status = 200;
    let body: unknown;
    try {
      body = await handle(req);
    } catch (e) {
      status =
        e instanceof RunError ? e.status : e instanceof z.ZodError ? 400 : 500;
      body = {
        message:
          e instanceof RunError
            ? e.message
            : status === 400
              ? "Invalid request body"
              : "Internal error",
      };
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const runs = process.env.GROQ_API_KEY
    ? new Runs({
        vaultlyUrl: env("VAULTLY_URL"),
        model: groqModel(),
        query: queryPostgres,
        logsIn,
        write: (line) => process.stdout.write(line),
      })
    : undefined;
  const port = Number(env("PORT", "8090"));
  const server = createAgentServer(runs).listen(port, () =>
    console.log(
      `report agent on :${port}${runs ? "" : " (off: GROQ_API_KEY is not set)"}`,
    ),
  );
  for (const signal of ["SIGINT", "SIGTERM"] as const)
    process.on(signal, () => {
      server.close(() => process.exit(0));
      server.closeIdleConnections();
    });
}
