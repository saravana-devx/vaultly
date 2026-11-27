import { api, parse } from "@/lib/api";
import {
  sampleProjectSchema,
  statsSchema,
  type SampleProject,
  type Stats,
} from "./schemas";

export const getStats = async (orgId: string): Promise<Stats> =>
  parse(statsSchema, await api(`/orgs/${orgId}/stats`), "stats");

const putSecret = (
  projectId: string,
  env: string,
  key: string,
  value: string,
  path = "/",
) =>
  api(`/projects/${projectId}/secrets`, {
    method: "PUT",
    body: { env, key, value, path },
    quiet: true,
  });

// One click gives a new workspace something to look at: a project with a few made-up secrets.
export async function createSampleProject(
  orgId: string,
): Promise<SampleProject> {
  const p = parse(
    sampleProjectSchema,
    await api(`/orgs/${orgId}/projects`, {
      method: "POST",
      body: { name: "sample-app" },
      quiet: true,
    }),
    "project",
  );
  const env = p.environments?.[0]?.slug || "dev";
  await putSecret(
    p.id,
    env,
    "DATABASE_URL",
    "postgres://app:change-me@localhost:5432/app",
  );
  await putSecret(p.id, env, "REDIS_URL", "redis://localhost:6379/0");
  await putSecret(
    p.id,
    env,
    "JWT_SIGNING_KEY",
    "sample-signing-key-not-a-real-secret",
  );
  await putSecret(p.id, env, "API_BASE_URL", "https://api.example.com");
  await putSecret(
    p.id,
    env,
    "STRIPE_SECRET_KEY",
    "sk_test_sample_not_a_real_key",
    "/payments",
  );
  return p;
}
