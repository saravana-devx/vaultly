import { api, parse } from "@/lib/api";
import {
  auditPageSchema,
  auditSearchSchema,
  type AuditPage,
  type AuditSearchResult,
} from "./schemas";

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

// Search one workspace's log with a sentence. Days like "today" are the browser's days.
export async function searchAudit(
  orgId: string,
  query: string,
): Promise<AuditSearchResult> {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return parse(
    auditSearchSchema,
    await api("/ai/audit-search", {
      method: "POST",
      body: { query, org_id: orgId, timezone },
      quiet: true,
    }),
    "audit search",
  );
}
