import { z } from "zod";

// Responses
export const mfaStatusSchema = z.looseObject({
  enabled: z.boolean(),
  enabled_at: z.string().nullish(),
  recovery_codes_left: z.number().optional(),
});
export type MfaStatus = z.infer<typeof mfaStatusSchema>;

export const mfaSetupSchema = z.looseObject({
  qr_png: z.string(),
  secret: z.string(),
});
export type MfaSetup = z.infer<typeof mfaSetupSchema>;

export const recoveryCodesSchema = z.looseObject({
  recovery_codes: z.array(z.string()),
});

export const passkeySchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  transports: z.array(z.string()).nullish(),
  synced: z.boolean(),
  created_at: z.string(),
  last_used_at: z.string().nullish(),
});
export type Passkey = z.infer<typeof passkeySchema>;
export const passkeyListSchema = z.array(passkeySchema);

export const passkeyAddedSchema = z.looseObject({
  passkey: passkeySchema,
  recovery_codes: z.array(z.string()).optional(),
});
export type PasskeyAdded = z.infer<typeof passkeyAddedSchema>;

export const personalTokenSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  prefix: z.string(),
  expires_at: z.string().nullish(),
  last_used_at: z.string().nullish(),
});
export type PersonalToken = z.infer<typeof personalTokenSchema>;
export const personalTokenListSchema = z.array(personalTokenSchema);

export const createdTokenSchema = z.looseObject({ token: z.string() });

export const restoreResultSchema = z.looseObject({
  restored: z.number(),
  secrets: z.number(),
  skipped: z
    .array(z.looseObject({ project: z.string(), reason: z.string() }))
    .optional(),
});
export type RestoreResult = z.infer<typeof restoreResultSchema>;

// Form input. The inputs carry the browser's own validation (required, pattern, minLength), so the
// schemas describe shapes only.
export const mfaEnableSchema = z.object({ code: z.string() });
export type MfaEnableInput = z.infer<typeof mfaEnableSchema>;

export const mfaActionSchema = z.object({
  password: z.string(),
  code: z.string(),
});
export type MfaActionInput = z.infer<typeof mfaActionSchema>;

export const passkeyFormSchema = z.object({ name: z.string() });
export type PasskeyForm = z.infer<typeof passkeyFormSchema>;

export const personalTokenFormSchema = z.object({
  name: z.string(),
  expire_days: z.string(),
});
export type PersonalTokenForm = z.infer<typeof personalTokenFormSchema>;

export const backupSchema = z.object({ passphrase: z.string() });
export type BackupInput = z.infer<typeof backupSchema>;
