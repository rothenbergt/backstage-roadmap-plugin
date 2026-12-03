import { screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import {
  entityPresentationApiRef,
  entityRouteRef,
} from '@backstage/plugin-catalog-react';
import { MentionMarkdown } from './MentionMarkdown';

const presentationApi = {
  forEntity: (entityRef: string) => ({
    snapshot: { entityRef, primaryTitle: entityRef },
    promise: Promise.resolve({ entityRef, primaryTitle: 'Jane Doe' }),
  }),
};

describe('MentionMarkdown', () => {
  it('links a mention to the user, labelled with their display name', async () => {
    await renderInTestApp(
      <TestApiProvider apis={[[entityPresentationApiRef, presentationApi]]}>
        <QueryClientProvider client={new QueryClient()}>
          <MentionMarkdown content="Thanks @user:default/jane.doe, **great** idea" />
        </QueryClientProvider>
      </TestApiProvider>,
      {
        mountedRoutes: {
          '/catalog/:namespace/:kind/:name': entityRouteRef,
        },
      },
    );

    expect(
      await screen.findByRole('link', { name: '@Jane Doe' }),
    ).toHaveAttribute('href', '/catalog/default/user/jane.doe');
    expect(screen.getByText('great')).toBeInTheDocument();
  });
});
