import { z } from "zod";

export const agentStatusSchema = z.looseObject({
  enabled: z.boolean(),
  sample: z.boolean(),
});
export type AgentStatus = z.infer<typeof agentStatusSchema>;

const accessRequestSchema = z.looseObject({
  secret_name: z.string(),
  environment: z.string(),
  path: z.string(),
  reason: z.string(),
  // a dynamic secret (the agent gets a login of its own) or a stored one; neither when the project has none
  dynamic_id: z.string().optional(),
  secret_id: z.string().optional(),
});
export type AccessRequest = z.infer<typeof accessRequestSchema>;

const cellSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);
const reportSchema = z.looseObject({
  name: z.string(),
  rows: z.array(z.record(z.string(), cellSchema)),
  login_deleted: z.boolean().optional(),
});
export type Report = z.infer<typeof reportSchema>;

export const runSchema = z.looseObject({
  id: z.string(),
  status: z.enum(["waiting", "done", "failed"]),
  question: z.string(),
  request: accessRequestSchema.optional(),
  answer: z.string().optional(),
  report: reportSchema.optional(),
  error: z.string().optional(),
});
export type Run = z.infer<typeof runSchema>;

const attemptSchema = z.looseObject({
  refused: z.boolean(),
  detail: z.string(),
});
export const reuseSchema = z.looseObject({
  token: attemptSchema,
  login: attemptSchema.optional(),
});
export type Reuse = z.infer<typeof reuseSchema>;

export const sampleSchema = z.looseObject({ dynamic_id: z.string() });

// Same limits as the server (internal/agentrun/dto.go).
export const MAX_QUESTION = 300;
export const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Type a longer question")
    .max(MAX_QUESTION, `Keep it under ${MAX_QUESTION} characters`),
});
