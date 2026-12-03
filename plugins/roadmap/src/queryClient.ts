import { QueryClient } from '@tanstack/react-query';

// Shared by the roadmap page and the home page widget so they reuse each
// other's cached features.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Signals invalidate caches instantly when installed, and window focus
      // refetching covers apps without them so an open board still catches up
      // on other users' changes.
      refetchOnWindowFocus: true,
      retry: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});
