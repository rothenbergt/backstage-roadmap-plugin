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

const renderSection = () =>
  renderInTestApp(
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

describe('CommentSection', () => {
  beforeEach(() => {
    mockAddComment.mockReset();
  });

  it('posts a comment with the mentioned user', async () => {
    await renderSection();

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

  it('posts once when the button is double clicked', async () => {
    await renderSection();

    await userEvent.type(screen.getByLabelText('Add a comment'), 'Nice idea');
    await userEvent.dblClick(
      screen.getByRole('button', { name: /post comment/i }),
    );

    expect(mockAddComment).toHaveBeenCalledTimes(1);
  });
});
