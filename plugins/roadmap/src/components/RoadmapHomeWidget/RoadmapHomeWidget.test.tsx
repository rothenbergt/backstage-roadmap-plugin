import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import { toastApiRef } from '@backstage/frontend-plugin-api';
import {
  Feature,
  FeatureStatus,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { roadmapApiRef } from '../../api';
import { queryClient } from '../../queryClient';
import { rootRouteRef } from '../../routes';
import { Actions, Content } from './RoadmapHomeWidget';
import { RoadmapHomeWidgetSettings } from './widgetParams';

const feature = (
  id: string,
  title: string,
  status: FeatureStatus,
  votes: number,
  createdAt: string,
): Feature => ({
  id,
  title,
  description: '',
  status,
  votes,
  author: 'user:default/guest',
  createdAt,
  updatedAt: createdAt,
});

const seed = () => [
  feature('1', 'Dark mode', FeatureStatus.Suggested, 5, '2026-01-01T00:00:00Z'),
  feature('2', 'CSV export', FeatureStatus.Planned, 9, '2026-02-01T00:00:00Z'),
  feature('3', 'Webhooks', FeatureStatus.InProgress, 5, '2026-03-01T00:00:00Z'),
  feature(
    '4',
    'SSO login',
    FeatureStatus.Completed,
    20,
    '2026-04-01T00:00:00Z',
  ),
  feature(
    '5',
    'Fax support',
    FeatureStatus.Declined,
    1,
    '2026-05-01T00:00:00Z',
  ),
];

// A tiny in-memory backend: the guest user has already voted for CSV export
const createApi = (features: Feature[] = seed()) => {
  const voted = new Set(['2']);
  return {
    getFeatures: jest.fn(async () => features.map(f => ({ ...f }))),
    hasVotedBatch: jest.fn(async (ids: string[]) =>
      Object.fromEntries(ids.map(id => [id, voted.has(id)])),
    ),
    toggleVote: jest.fn(async (id: string) => {
      const target = features.find(f => f.id === id)!;
      const voteAdded = !voted.has(id);
      target.votes += voteAdded ? 1 : -1;
      if (voteAdded) voted.add(id);
      else voted.delete(id);
      return { voteAdded, voteCount: target.votes };
    }),
  };
};

const renderWidget = async (
  settings: RoadmapHomeWidgetSettings = {},
  api = createApi(),
) => {
  await renderInTestApp(
    <TestApiProvider
      apis={[
        [roadmapApiRef, api],
        [toastApiRef, { post: jest.fn() }],
      ]}
    >
      <Content {...settings} />
      <Actions />
    </TestApiProvider>,
    { mountedRoutes: { '/roadmap': rootRouteRef } },
  );
  return api;
};

const shownTitles = () =>
  screen
    .getAllByRole('listitem')
    .map(item => item.querySelector('[title]')?.getAttribute('title'));

describe('RoadmapHomeWidget', () => {
  // The widget shares the page's query client, so drop its cache between tests
  afterEach(() => queryClient.clear());

  it('shows open features by default, most voted first', async () => {
    await renderWidget();
    await screen.findByRole('list');

    expect(shownTitles()).toEqual(['CSV export', 'Dark mode', 'Webhooks']);
    expect(screen.getByText('Planned')).toBeInTheDocument();
  });

  it('links each feature and the full roadmap', async () => {
    await renderWidget();

    expect(
      await screen.findByRole('link', { name: /CSV export/ }),
    ).toHaveAttribute('href', '/roadmap?feature=2');
    expect(
      screen.getByRole('button', { name: 'View full roadmap' }),
    ).toHaveAttribute('href', '/roadmap');
  });

  it('applies the status, sort, and limit settings', async () => {
    await renderWidget({
      statuses: [
        FeatureStatus.Suggested,
        FeatureStatus.Completed,
        FeatureStatus.Declined,
      ],
      sort: 'newest',
      limit: 1,
    });
    await screen.findByRole('list');

    // Newest, but with the fewest votes
    expect(shownTitles()).toEqual(['Fax support']);
  });

  it('marks the features the user already voted for', async () => {
    await renderWidget();

    expect(
      await screen.findByRole('button', {
        name: 'Remove vote from CSV export, 9 votes',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Vote for Webhooks, 5 votes' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('toggles a vote without reordering the rows', async () => {
    const api = await renderWidget();

    await userEvent.click(
      await screen.findByRole('button', { name: 'Vote for Webhooks, 5 votes' }),
    );

    expect(
      await screen.findByRole('button', {
        name: 'Remove vote from Webhooks, 6 votes',
      }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(api.toggleVote).toHaveBeenCalledWith('3');
    // Webhooks now outranks Dark mode but stays put until the next visit
    await waitFor(() => expect(api.getFeatures).toHaveBeenCalledTimes(2));
    expect(shownTitles()).toEqual(['CSV export', 'Dark mode', 'Webhooks']);

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Remove vote from Webhooks, 6 votes',
      }),
    );

    expect(
      await screen.findByRole('button', { name: 'Vote for Webhooks, 5 votes' }),
    ).toBeInTheDocument();
  });

  it('points to the roadmap when nothing matches', async () => {
    await renderWidget({}, createApi([]));

    expect(
      await screen.findByText(/Nothing to show here yet/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Suggest a feature' }),
    ).toHaveAttribute('href', '/roadmap');
  });
});
