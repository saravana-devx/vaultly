import "./tracing.ts";
import { ChatGroq } from "@langchain/groq";
import { env } from "./config.ts";
import { TOOL_SPECS, type Model } from "./graph.ts";

export const groqModel = (): Model =>
  new ChatGroq({
    apiKey: env("GROQ_API_KEY"),
    model: env("GROQ_CHAT_MODEL", "openai/gpt-oss-120b"),
    temperature: 0,
    maxRetries: 1,
  }).bindTools(TOOL_SPECS, { parallel_tool_calls: false });
