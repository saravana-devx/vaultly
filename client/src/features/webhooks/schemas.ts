import { z } from "zod";

// Add-webhook form (the event checkboxes are collected separately)
export const webhookFormSchema = z.object({
  name: z.string(),
  url: z.string(),
});

export const webhookSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  events: z.array(z.string()),
  active: z.boolean(),
  last_delivery_at: z.string().nullish(),
  last_status: z.number().nullish(),
  last_error: z.string().nullish(),
});

export const createdWebhookSchema = z.looseObject({ secret: z.string() });

export const testResultSchema = z.looseObject({
  error: z.string().nullish(),
  duration_ms: z.number().optional(),
  status: z.number().optional(),
});

export const deliverySchema = z.looseObject({
  action: z.string(),
  status: z.number().nullish(),
  error: z.string().nullish(),
  attempts: z.number(),
  duration_ms: z.number(),
  at: z.string(),
});

export type WebhookFormInput = z.infer<typeof webhookFormSchema>;
export type Webhook = z.infer<typeof webhookSchema>;
export type TestResult = z.infer<typeof testResultSchema>;
export type Delivery = z.infer<typeof deliverySchema>;
