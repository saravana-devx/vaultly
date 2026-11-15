import { z } from "zod";

// Add-integration form (the provider-specific `config` fields are collected separately, per provider)
export const integrationFormSchema = z.object({
  name: z.string(),
  env: z.string().optional(),
  path: z.string(),
  auto_sync: z.boolean(),
});

export const integrationSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  env: z.string(),
  path: z.string(),
  config: z.looseObject({
    repo: z.string().optional(),
    project_id: z.string().optional(),
    environment: z.string().optional(),
  }),
  auto_sync: z.boolean(),
  last_synced_at: z.string().nullish(),
  last_status: z.string().nullish(),
  last_error: z.string().nullish(),
});

export const syncResultSchema = z.looseObject({
  pushed: z.number(),
  skipped: z.array(z.unknown()).nullish(),
});

export type IntegrationFormInput = z.infer<typeof integrationFormSchema>;
export type Integration = z.infer<typeof integrationSchema>;
export type SyncResult = z.infer<typeof syncResultSchema>;
