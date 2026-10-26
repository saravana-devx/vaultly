import { useDebounceValue } from "usehooks-ts";

// `value`, but only after it has stopped changing for `ms` milliseconds (for search boxes).
export function useDebouncedValue<T>(value: T, ms: number) {
  return useDebounceValue(value, ms)[0];
}
