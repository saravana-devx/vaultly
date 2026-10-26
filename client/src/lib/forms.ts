import type { z } from "zod";

export type FormResult<T> =
  { ok: true; data: T } | { ok: false; error: string; field?: string };

/**
 * Validate form values with a zod schema. On failure, returns the first issue's message (the same
 * short sentence the form showed before) and the name of the field it belongs to.
 */
export function validate<S extends z.ZodType>(
  schema: S,
  values: unknown,
): FormResult<z.infer<S>> {
  const result = schema.safeParse(values);
  if (result.success) return { ok: true, data: result.data };
  const issue = result.error.issues[0];
  return {
    ok: false,
    error: issue?.message ?? "Invalid input",
    field: issue?.path.length ? String(issue.path[0]) : undefined,
  };
}
