import { api, parse } from "@/lib/api";
import {
  answerSchema,
  statusSchema,
  type Answer,
  type AssistantStatus,
} from "./schemas";

export async function getAssistantStatus(): Promise<AssistantStatus> {
  return parse(statusSchema, await api("/ai/status"), "assistant status");
}

export async function askDocs(question: string): Promise<Answer> {
  return parse(
    answerSchema,
    await api("/ai/ask", { method: "POST", body: { question }, quiet: true }),
    "answer",
  );
}
