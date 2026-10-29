import { z } from "zod";

// ---- Responses (fields the UI reads; extra keys are allowed) ----

export const environmentSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  protected: z.boolean().optional(),
});
export type Environment = z.infer<typeof environmentSchema>;

export const projectSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  role: z.string().optional(),
  environments: z.array(environmentSchema),
  secret_count: z.number().optional(),
  last_activity: z.string().nullish(),
  created_at: z.string().optional(),
});
export type Project = z.infer<typeof projectSchema>;

export const secretSchema = z.looseObject({
  id: z.string(),
  key: z.string(),
  comment: z.string().nullish(),
  path: z.string().optional(),
  tags: z.array(z.string()).nullish(),
  version: z.number().optional(),
  expires_at: z.string().nullish(),
  updated_at: z.string().optional(),
  updated_by: z.string().optional(),
  value: z.string().optional(),
});
export type Secret = z.infer<typeof secretSchema>;

export const secretListSchema = z.looseObject({
  secrets: z.array(secretSchema),
  folders: z.array(z.string()).optional(),
});
export type SecretList = z.infer<typeof secretListSchema>;

export const secretValueSchema = z.looseObject({
  value: z.string(),
  resolved: z.string().nullish(),
});
export type SecretValue = z.infer<typeof secretValueSchema>;

export const secretSearchResultSchema = secretSchema.extend({
  env: z.string(),
  path: z.string(),
});
export type SecretSearchResult = z.infer<typeof secretSearchResultSchema>;

export const secretSearchSchema = z.looseObject({
  results: z.array(secretSearchResultSchema),
});

export const secretVersionSchema = z.looseObject({
  version: z.number(),
  action: z.string(),
  actor: z.string().nullish(),
  at: z.string(),
});
export type SecretVersion = z.infer<typeof secretVersionSchema>;

export const importResultSchema = z.looseObject({
  created: z.number(),
  updated: z.number(),
});

export const tokenSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  prefix: z.string(),
  env: z.string(),
  path: z.string(),
  can_write: z.boolean().optional(),
  allowed_cidrs: z.array(z.string()).nullish(),
  expires_at: z.string().nullish(),
  last_used_at: z.string().nullish(),
});
export type Token = z.infer<typeof tokenSchema>;

export const createdTokenSchema = z.looseObject({ token: z.string() });

// ---- Forms ----

export const newProjectSchema = z.object({ name: z.string() });
export type NewProjectInput = z.infer<typeof newProjectSchema>;

export const newEnvironmentSchema = z.object({ name: z.string() });
export type NewEnvironmentInput = z.infer<typeof newEnvironmentSchema>;

export const secretFormSchema = z.object({
  key: z.string(),
  value: z.string(),
  comment: z.string(),
  path: z.string(),
  tags: z.string(),
  expires: z.string(),
});
export type SecretFormInput = z.infer<typeof secretFormSchema>;

export const importFormSchema = z.object({ content: z.string() });
export type ImportFormInput = z.infer<typeof importFormSchema>;

export const tokenFormSchema = z.object({
  name: z.string(),
  env: z.string(),
  path: z.string(),
  can_write: z.boolean(),
  expire_days: z.union([z.string(), z.number()]),
  ips: z.string(),
});
export type TokenFormInput = z.infer<typeof tokenFormSchema>;
