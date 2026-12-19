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
  metadata: z
    .looseObject({
      env: z.string().optional(),
      agent_name: z.string().optional(), // AI agent events
      reason: z.string().optional(),
    })
    .nullish(),
});

export const auditPageSchema = z.looseObject({
  events: z.array(auditEventSchema),
  next: z.string().optional(),
});

export type AuditEvent = z.infer<typeof auditEventSchema>;
export type AuditPage = z.infer<typeof auditPageSchema>;

// A plain-English search: the server says how it read the sentence, next to what it found.
export const auditSearchSchema = z.looseObject({
  filters_used: z.looseObject({
    action: z.string().optional(),
    environment: z.string().optional(),
    actor: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    limit: z.number(),
  }),
  results: z.array(auditEventSchema),
});
export type AuditSearchResult = z.infer<typeof auditSearchSchema>;

export const auditQuerySchema = z.object({
  query: z
    .string()
    .trim()
    .min(3, "Type a longer question")
    .max(500, "Keep it under 500 characters"),
});
