import { api, parse } from "@/lib/api";
import { auditPageSchema, type AuditPage } from "./schemas";

// One page of the audit log. `before` is the last event id of the previous page; `kind` filters on the server.
export async function getAuditPage(
  orgId: string,
  opts: { before?: string; kind?: string } = {},
): Promise<AuditPage> {
  const params = new URLSearchParams();
  if (opts.before) params.set("before", opts.before);
  if (opts.kind) params.set("kind", opts.kind);
  return parse(
    auditPageSchema,
    await api(`/orgs/${orgId}/audit${params.size ? `?${params}` : ""}`),
    "audit page",
  );
}
