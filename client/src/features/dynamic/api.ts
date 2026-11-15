import { z } from "zod";
import { api, parse } from "@/lib/api";
import {
  dynamicConfigSchema,
  leaseCredentialsSchema,
  leaseSchema,
  type DynamicConfig,
  type DynamicFormInput,
  type Lease,
  type LeaseCredentials,
} from "./schemas";

export const listDynamic = async (pid: string): Promise<DynamicConfig[]> =>
  parse(
    z.array(dynamicConfigSchema),
    await api(`/projects/${pid}/dynamic`),
    "dynamic secrets",
  );

export const createDynamic = (pid: string, v: DynamicFormInput) =>
  api(`/projects/${pid}/dynamic`, {
    method: "POST",
    body: {
      name: v.name,
      env: v.env,
      admin_url: v.admin_url,
      grants: v.grants
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      default_ttl_s: v.ttl * 60,
      max_ttl_s: v.max * 60,
    },
  });

export const deleteDynamic = (pid: string, id: string) =>
  api(`/projects/${pid}/dynamic/${id}`, { method: "DELETE" });

export const generateLease = async (
  pid: string,
  id: string,
): Promise<LeaseCredentials> =>
  parse(
    leaseCredentialsSchema,
    await api(`/projects/${pid}/dynamic/${id}/lease`, {
      method: "POST",
      body: {},
      quiet: true,
    }),
    "lease",
  );

export const listLeases = async (pid: string, id: string): Promise<Lease[]> =>
  parse(
    z.array(leaseSchema),
    await api(`/projects/${pid}/dynamic/${id}/leases`),
    "leases",
  );

export const revokeLease = (pid: string, id: string, leaseId: string) =>
  api(`/projects/${pid}/dynamic/${id}/leases/${leaseId}`, {
    method: "DELETE",
  });
