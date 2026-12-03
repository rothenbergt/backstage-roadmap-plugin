import { createElement } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RoadmapBoard } from './features/board/RoadmapBoard';
import { queryClient } from './queryClient';

export const WrappedRoadmapComponent = () => {
  return createElement(
    QueryClientProvider,
    { client: queryClient },
    createElement(RoadmapBoard),
  );
};
