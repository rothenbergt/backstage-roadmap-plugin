import { fireEvent, waitFor } from '@testing-library/react';
import { renderInTestApp } from '@backstage/test-utils';
import { CommentSection } from './CommentSection';

const mockAddComment = jest.fn();
const mockApi = {
  getEntities: jest.fn(),
  post: jest.fn(),
};

jest.mock('@backstage/core-plugin-api', () => ({
  ...jest.requireActual('@backstage/core-plugin-api'),
  useApi: () => mockApi,
}));

jest.mock('../../hooks', () => ({
  useComments: () => ({ data: [], isLoading: false }),
  useAddComment: () => ({ mutate: mockAddComment, isPending: false }),
  useDeleteComment: () => ({ mutate: jest.fn(), isPending: false }),
}));

describe('CommentSection user mentions', () => {
  beforeEach(() => {
    mockAddComment.mockReset();
    mockApi.getEntities.mockReset().mockResolvedValue({
      items: [
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'j.lestein', namespace: 'default' },
          spec: { profile: { displayName: 'Joshua Stein' } },
        },
        {
          apiVersion: 'backstage.io/v1alpha1',
          kind: 'User',
          metadata: { name: 'richbeck2', namespace: 'default' },
          spec: { profile: { displayName: 'Richard Beck' } },
        },
      ],
    });
  });

  it('filters catalog users and inserts a profile link when selected', async () => {
    const { findByRole, getByLabelText, getByText, queryByText } =
      await renderInTestApp(<CommentSection featureId="feature-1" />);
    const input = getByLabelText('Add a comment');

    fireEvent.change(input, {
      target: { value: '@jos', selectionStart: 4 },
    });

    expect(await findByRole('option')).toHaveTextContent('j.lestein');
    expect(getByText('Joshua Stein')).toBeInTheDocument();
    expect(queryByText('Richard Beck')).not.toBeInTheDocument();
    expect(mockApi.getEntities).toHaveBeenCalledWith(
      expect.objectContaining({ filter: { kind: 'User' } }),
    );

    fireEvent.click(await findByRole('option'));
    expect(input).toHaveValue('[Joshua Stein](/catalog/user/j.lestein) ');

    fireEvent.submit(input.closest('form')!);
    await waitFor(() => {
      expect(mockAddComment).toHaveBeenCalledWith(
        '[Joshua Stein](/catalog/user/j.lestein) ',
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      );
    });
  });
});
