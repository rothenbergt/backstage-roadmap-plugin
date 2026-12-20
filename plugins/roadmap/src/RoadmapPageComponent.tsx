import { createElement } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactRouterV6PageRouter } from '@backstage/frontend-adapter-react-router-v6';
import { RoadmapBoard } from './features/board/RoadmapBoard';
import { queryClient } from './queryClient';

// The board reads the `feature` search param through react-router, so the page
// declares its router explicitly. Outside a new frontend system app (unit
// tests, legacy apps) the adapter just renders its children.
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
