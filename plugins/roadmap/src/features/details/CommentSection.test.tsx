import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import { coreApis } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { CommentSection } from './CommentSection';

const mockAddComment = jest.fn();
jest.mock('../../hooks', () => ({
  ...jest.requireActual('../../hooks'),
  useComments: () => ({ data: [], isLoading: false }),
  useAddComment: () => ({ mutate: mockAddComment, isPending: false }),
  useDeleteComment: () => ({ mutate: jest.fn(), isPending: false }),
}));

describe('CommentSection', () => {
  it('posts a comment with the mentioned user', async () => {
    const catalogApi = {
      queryEntities: jest.fn().mockResolvedValue({
        items: [
          {
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'User',
            metadata: { name: 'j.lestein', namespace: 'default' },
          },
        ],
        totalItems: 1,
        pageInfo: {},
      }),
    };

    await renderInTestApp(
      <TestApiProvider
        apis={[
          [catalogApiRef, catalogApi],
          [coreApis.toast, { post: jest.fn() }],
        ]}
      >
        <QueryClientProvider client={new QueryClient()}>
          <CommentSection featureId="feature-1" />
        </QueryClientProvider>
      </TestApiProvider>,
    );

    await userEvent.type(screen.getByLabelText('Add a comment'), '@jos');
    await userEvent.click(await screen.findByRole('option'));
    await userEvent.click(
      screen.getByRole('button', { name: /post comment/i }),
    );

    await waitFor(() =>
      expect(mockAddComment).toHaveBeenCalledWith(
        '@user:default/j.lestein ',
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      ),
    );
  });
});
