import { z } from "zod";
import { api, parse } from "@/lib/api";
import {
  createdTokenSchema,
  importResultSchema,
  projectSchema,
  secretListSchema,
  secretSearchSchema,
  secretValueSchema,
  secretVersionSchema,
  tokenSchema,
  type Project,
  type SecretList,
  type SecretSearchResult,
  type SecretValue,
  type SecretVersion,
  type Token,
} from "./schemas";

// ---- Projects and environments ----

export async function listProjects(orgId: string): Promise<Project[]> {
  return parse(
    z.array(projectSchema),
    await api(`/orgs/${orgId}/projects`),
    "project list",
  );
}

export async function getProject(pid: string): Promise<Project> {
  return parse(projectSchema, await api(`/projects/${pid}`), "project");
}

export const createProject = (orgId: string, name: string) =>
  api(`/orgs/${orgId}/projects`, { method: "POST", body: { name } });

export const deleteProject = (pid: string) =>
  api(`/projects/${pid}`, { method: "DELETE" });

export const createEnvironment = (pid: string, name: string) =>
  api(`/projects/${pid}/environments`, { method: "POST", body: { name } });

export const setEnvironmentProtected = (
  pid: string,
  envId: string,
  isProtected: boolean,
) =>
  api(`/projects/${pid}/environments/${envId}`, {
    method: "PATCH",
    body: { protected: isProtected },
  });

export const deleteEnvironment = (pid: string, envId: string) =>
  api(`/projects/${pid}/environments/${envId}`, { method: "DELETE" });

// ---- Secrets ----

export const secretsUrl = (
  pid: string,
  env: string,
  path: string,
  tag: string,
) =>
  `/projects/${pid}/secrets?env=${env}&path=${encodeURIComponent(path)}${tag ? `&tag=${encodeURIComponent(tag)}` : ""}`;

export async function listSecrets(url: string): Promise<SecretList> {
  return parse(secretListSchema, await api(url), "secret list");
}

export async function searchSecrets(
  pid: string,
  term: string,
): Promise<SecretSearchResult[]> {
  const d = parse(
    secretSearchSchema,
    await api(`/projects/${pid}/secrets/search?q=${encodeURIComponent(term)}`),
    "secret search",
  );
  return d.results;
}

export async function getSecretValue(
  pid: string,
  secretId: string,
): Promise<SecretValue> {
  return parse(
    secretValueSchema,
    await api(`/projects/${pid}/secrets/${secretId}`),
    "secret",
  );
}

export interface SecretPayload {
  env: string;
  key: string;
  value: string;
  comment: string;
  path: string;
  tags: string[];
  expires_at?: string;
  clear_expiry?: boolean;
}

export const saveSecret = (pid: string, body: SecretPayload) =>
  api(`/projects/${pid}/secrets`, { method: "PUT", body });

export const deleteSecret = (pid: string, secretId: string) =>
  api(`/projects/${pid}/secrets/${secretId}`, { method: "DELETE" });

export async function rotateSecret(
  pid: string,
  secretId: string,
): Promise<SecretValue> {
  return parse(
    secretValueSchema,
    await api(`/projects/${pid}/secrets/${secretId}/rotate`, {
      method: "POST",
      body: {},
    }),
    "rotated secret",
  );
}

// the .env text of one folder
export const exportSecrets = (
  pid: string,
  env: string,
  path: string,
): Promise<string> =>
  api(
    `/projects/${pid}/secrets/export?env=${env}&path=${encodeURIComponent(path)}&format=dotenv`,
  );

export async function importSecrets(
  pid: string,
  env: string,
  path: string,
  content: string,
) {
  return parse(
    importResultSchema,
    await api(`/projects/${pid}/secrets/import`, {
      method: "POST",
      body: { env, path, content },
      quiet: true,
    }),
    "import result",
  );
}

export async function listVersions(
  pid: string,
  secretId: string,
): Promise<SecretVersion[]> {
  return parse(
    z.array(secretVersionSchema),
    await api(`/projects/${pid}/secrets/${secretId}/versions`),
    "version list",
  );
}

export const rollbackSecret = (
  pid: string,
  secretId: string,
  version: number,
) =>
  api(`/projects/${pid}/secrets/${secretId}/rollback`, {
    method: "POST",
    body: { version },
  });

// ---- Service tokens ----

export async function listTokens(pid: string): Promise<Token[]> {
  return parse(
    z.array(tokenSchema),
    await api(`/projects/${pid}/tokens`),
    "token list",
  );
}

export interface TokenPayload {
  name: string;
  env: string;
  path: string;
  can_write: boolean;
  expire_days: number;
  allowed_cidrs: string[];
}

export async function createToken(
  pid: string,
  body: TokenPayload,
): Promise<string> {
  const d = parse(
    createdTokenSchema,
    await api(`/projects/${pid}/tokens`, { method: "POST", body }),
    "new token",
  );
  return d.token;
}

export const revokeToken = (pid: string, tokenId: string) =>
  api(`/projects/${pid}/tokens/${tokenId}`, { method: "DELETE" });
