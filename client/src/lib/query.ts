import { QueryClient } from "@tanstack/react-query";

// One cache for all server data. Failed requests are not retried (pages show the error),
// and data is refetched when a mutation invalidates it rather than on every window focus.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30_000 },
  },
});
