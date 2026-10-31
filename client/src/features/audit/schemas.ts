import { z } from "zod";

export const auditEventSchema = z.looseObject({
  id: z.string(),
  action: z.string(),
  actor: z.string(),
  resource: z.string().nullish(),
  ip: z.string().nullish(),
  at: z.string(),
  project: z.string().nullish(),
  project_id: z.string().nullish(),
  metadata: z.looseObject({ env: z.string().optional() }).nullish(),
});

export const auditPageSchema = z.looseObject({
  events: z.array(auditEventSchema),
  next: z.string().optional(),
});

export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditPage = z.infer<typeof auditPageSchema>;
