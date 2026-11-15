import { z } from "zod";
import { api, parse } from "@/lib/api";
import {
  createdWebhookSchema,
  deliverySchema,
  testResultSchema,
  webhookSchema,
  type Delivery,
  type TestResult,
  type Webhook,
  type WebhookFormInput,
} from "./schemas";

export const listWebhooks = async (pid: string): Promise<Webhook[]> =>
  parse(
    z.array(webhookSchema),
    await api(`/projects/${pid}/webhooks`),
    "webhooks",
  );

// Resolves to the signing secret, which the server shows only once.
export async function createWebhook(
  pid: string,
  v: WebhookFormInput,
  events: string[],
): Promise<string> {
  const r = parse(
    createdWebhookSchema,
    await api(`/projects/${pid}/webhooks`, {
      method: "POST",
      body: { ...v, events },
    }),
    "created webhook",
  );
  return r.secret;
}

export const testWebhook = async (
  pid: string,
  id: string,
): Promise<TestResult> =>
  parse(
    testResultSchema,
    await api(`/projects/${pid}/webhooks/${id}/test`, {
      method: "POST",
      quiet: true,
    }),
    "test result",
  );

export const setWebhookActive = (pid: string, id: string, active: boolean) =>
  api(`/projects/${pid}/webhooks/${id}`, { method: "PATCH", body: { active } });

export const deleteWebhook = (pid: string, id: string) =>
  api(`/projects/${pid}/webhooks/${id}`, { method: "DELETE" });

export const listDeliveries = async (
  pid: string,
  id: string,
): Promise<Delivery[]> =>
  parse(
    z.array(deliverySchema),
    await api(`/projects/${pid}/webhooks/${id}/deliveries`),
    "deliveries",
  );
