import { z } from "zod";
import { api, parse } from "@/lib/api";
import {
  integrationSchema,
  syncResultSchema,
  type Integration,
  type IntegrationFormInput,
  type SyncResult,
} from "./schemas";

export const listIntegrations = async (pid: string): Promise<Integration[]> =>
  parse(
    z.array(integrationSchema),
    await api(`/projects/${pid}/integrations`),
    "integrations",
  );

export const createIntegration = (
  pid: string,
  provider: string,
  v: IntegrationFormInput,
  config: Record<string, string>,
) =>
  api(`/projects/${pid}/integrations`, {
    method: "POST",
    body: { provider, ...v, config },
  });

export const syncIntegration = async (
  pid: string,
  id: string,
): Promise<SyncResult> =>
  parse(
    syncResultSchema,
    await api(`/projects/${pid}/integrations/${id}/sync`, {
      method: "POST",
      quiet: true,
    }),
    "sync result",
  );

export const setAutoSync = (pid: string, id: string, autoSync: boolean) =>
  api(`/projects/${pid}/integrations/${id}`, {
    method: "PATCH",
    body: { auto_sync: autoSync },
  });

export const deleteIntegration = (pid: string, id: string) =>
  api(`/projects/${pid}/integrations/${id}`, { method: "DELETE" });
