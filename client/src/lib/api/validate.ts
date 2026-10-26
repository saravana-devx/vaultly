import type { z } from "zod";

/**
 * Check an API response against a zod schema and give it a type.
 *
 * The data is returned exactly as received (never transformed, never stripped), and a mismatch only
 * logs a warning in development: the UI must keep working if the server adds or omits a field.
 */
export function parse<S extends z.ZodType>(
  schema: S,
  data: unknown,
  what = "response",
): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success && import.meta.env.DEV) {
    console.warn(`[api] unexpected ${what}`, result.error.issues);
  }
  return data as z.infer<S>;
}
