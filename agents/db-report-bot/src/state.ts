import type { MemorySaver } from "@langchain/langgraph";

/** Everything the checkpointer holds, as text: every step's state, pending writes and interrupts. */
export function dumpState(saver: MemorySaver): string {
  const decoder = new TextDecoder();
  const readable = (v: unknown): unknown => {
    if (v instanceof Uint8Array) return decoder.decode(v);
    if (Array.isArray(v)) return v.map(readable);
    if (v && typeof v === "object")
      return Object.fromEntries(
        Object.entries(v).map(([k, x]) => [k, readable(x)]),
      );
    return v;
  };
  return JSON.stringify(
    { storage: readable(saver.storage), writes: readable(saver.writes) },
    null,
    2,
  );
}
