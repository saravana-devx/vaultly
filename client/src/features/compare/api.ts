import { api, parse } from "@/lib/api";
import { compareSchema, type CompareResult } from "./schemas";

export const compareUrl = (pid: string, envs: string[], path: string) =>
  `/projects/${pid}/secrets/compare?envs=${encodeURIComponent(envs.join(","))}&path=${encodeURIComponent(path)}`;

export async function compareEnvironments(
  pid: string,
  envs: string[],
  path: string,
): Promise<CompareResult> {
  return parse(
    compareSchema,
    await api(compareUrl(pid, envs, path)),
    "comparison",
  );
}
