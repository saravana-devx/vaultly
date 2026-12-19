import { z } from "zod";

export const statusSchema = z.looseObject({ enabled: z.boolean() });
export type AssistantStatus = z.infer<typeof statusSchema>;

// Same limits as the server (internal/ai/dto.go).
export const MAX_QUESTION = 500;
export const questionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(3, "Type a longer question")
    .max(MAX_QUESTION, `Keep it under ${MAX_QUESTION} characters`),
});

export const answerSchema = z.looseObject({
  answer: z.string(),
  sources: z.array(z.looseObject({ source: z.string(), snippet: z.string() })),
});
export type Answer = z.infer<typeof answerSchema>;
