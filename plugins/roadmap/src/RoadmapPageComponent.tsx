import { createElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { RoadmapBoard } from './features/board/RoadmapBoard';

const queryClient = new QueryClient({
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

// The board reads the `feature` search param through react-router, so the page
// declares its router explicitly. Outside the new frontend system (the legacy
// dev app, unit tests) the adapter just renders its children.
export const WrappedRoadmapComponent = () => {
  return createElement(
    ReactRouterV6PageRouter,
    null,
    createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RoadmapBoard),
    ),
  );
};
