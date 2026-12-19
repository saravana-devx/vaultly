import { api, parse } from "@/lib/api";
import {
  agentStatusSchema,
  reuseSchema,
  runSchema,
  sampleSchema,
  type AccessRequest,
  type AgentStatus,
  type Reuse,
  type Run,
} from "./schemas";

const post = (path: string, body?: unknown) =>
  api(path, { method: "POST", body, quiet: true });

export async function getAgentStatus(): Promise<AgentStatus> {
  return parse(agentStatusSchema, await api("/agent-runs/status"), "status");
}

export async function startRun(
  projectId: string,
  question: string,
): Promise<Run> {
  return parse(
    runSchema,
    await post("/agent-runs", { project_id: projectId, question }),
    "run",
  );
}

// Sends back what the person was shown. The answer never holds the token made for it.
export async function approveRun(id: string, r: AccessRequest): Promise<Run> {
  return parse(
    runSchema,
    await post(`/agent-runs/${id}/approve`, {
      dynamic_id: r.dynamic_id,
      secret_id: r.dynamic_id ? undefined : r.secret_id,
      environment: r.environment,
      reason: r.reason,
    }),
    "run",
  );
}

export async function denyRun(id: string): Promise<Run> {
  return parse(runSchema, await post(`/agent-runs/${id}/deny`), "run");
}

export async function reuseToken(id: string): Promise<Reuse> {
  return parse(reuseSchema, await post(`/agent-runs/${id}/reuse`), "reuse");
}

export async function setUpTemporaryLogins(projectId: string): Promise<string> {
  const d = parse(
    sampleSchema,
    await post("/agent-runs/sample", { project_id: projectId }),
    "sample login",
  );
  return d.dynamic_id;
}
