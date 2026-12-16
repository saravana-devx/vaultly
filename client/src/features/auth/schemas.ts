import { z } from "zod";

// Response shapes (only the fields the UI reads).
export const userSchema = z.looseObject({
  id: z.string(),
  email: z.string(),
  name: z.string().optional(),
});
export type AuthUser = z.infer<typeof userSchema>;

export const orgSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  slug: z.string().optional(),
  role: z.string().optional(),
});
export type AuthOrg = z.infer<typeof orgSchema>;

export const orgListSchema = z.array(orgSchema);

export const stepUpSchema = z.looseObject({
  step_up_token: z.string(),
  expires_in: z.number(),
});
export type StepUp = z.infer<typeof stepUpSchema>;

// Form input. The browser's own validation (required, type, minLength, pattern) runs first, so the
// schemas only describe the shape of the values; the field is called "new" to keep its input name.
export const loginSchema = z.object({
  email: z.string(),
  password: z.string(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const mfaCodeSchema = z.object({ code: z.string() });
export type MfaCodeInput = z.infer<typeof mfaCodeSchema>;

// The passkey step has no fields: the browser's own prompt collects the fingerprint or PIN.
export const passkeyStepSchema = z.object({});

export const registerFormSchema = z.object({
  name: z.string(),
  email: z.string(),
  new: z.string(),
  org: z.string(),
});
export type RegisterFormInput = z.infer<typeof registerFormSchema>;

export const registerSchema = z.object({
  name: z.string(),
  email: z.string(),
  password: z.string(),
  org_name: z.string(),
});
export type RegisterInput = z.infer<typeof registerSchema>;
