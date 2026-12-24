import { useMemo, useState } from 'react';
import { Button, ButtonLink, Flex, Link, Skeleton, Text } from '@backstage/ui';
import { RiThumbUpFill, RiThumbUpLine } from '@remixicon/react';
import { ResponseErrorPanel } from '@backstage/core-components';
import { useRouteRef } from '@backstage/core-plugin-api';
import { QueryClientProvider } from '@tanstack/react-query';
import {
  useFeatures,
  useRoadmapLiveUpdates,
  useStatusColors,
  useToggleVote,
} from '../../hooks';
import { queryClient } from '../../queryClient';
import { rootRouteRef } from '../../routes';
import {
  DEFAULT_WIDGET_SETTINGS,
  RoadmapHomeWidgetSettings,
} from './widgetParams';
import styles from './RoadmapHomeWidget.module.css';

const FeatureList = (props: RoadmapHomeWidgetSettings) => {
  const {
    statuses = DEFAULT_WIDGET_SETTINGS.statuses,
    sort = DEFAULT_WIDGET_SETTINGS.sort,
    limit = DEFAULT_WIDGET_SETTINGS.limit,
  } = props;
  const statusColors = useStatusColors();
  const roadmapLink = useRouteRef(rootRouteRef);
  // Same list as the board, so hidden columns and retention already apply
  const { data: features, isLoading, error } = useFeatures();
  const { mutate: toggleVote, isPending } = useToggleVote();
  useRoadmapLiveUpdates();
  // Whether the user had voted for a feature before first toggling it on this
  // card. Sorting leaves their own change out so a row does not jump away
  // from the pointer right after a click.
  const [votedBefore, setVotedBefore] = useState<Record<string, boolean>>({});

  const shown = useMemo(() => {
    if (!features) return [];
    // Derived from the cached row so the count and the offset move together
    const rank = (f: { id: string; votes: number; hasVoted: boolean }) =>
      f.votes - (Number(f.hasVoted) - Number(votedBefore[f.id] ?? f.hasVoted));
    return features
      .filter(f => statuses.includes(f.status))
      .sort((a, b) =>
        sort === 'newest'
          ? b.createdAt.localeCompare(a.createdAt)
          : rank(b) - rank(a),
      )
      .slice(0, limit);
  }, [features, votedBefore, statuses, sort, limit]);

  const handleVote = (id: string, hasVoted: boolean) => {
    // Ignore presses while a toggle is in flight so a double click cannot
    // race two overlapping requests. The button stays enabled, so it keeps
    // keyboard focus.
    if (isPending) {
      return;
    }
    setVotedBefore(prev => (id in prev ? prev : { ...prev, [id]: hasVoted }));
    toggleVote(id);
  };

  if (isLoading) {
    return (
      <Flex direction="column" gap="3" aria-busy="true">
        {Array.from({ length: Math.min(limit, 5) }, (_, i) => (
          <Skeleton key={i} width="100%" height={24} />
        ))}
      </Flex>
    );
  }

  // Only when there is nothing to show, like on the board
  if (error && !features) {
    return <ResponseErrorPanel error={error} />;
  }

  if (shown.length === 0) {
    return (
      <Text as="p" variant="body-small" color="secondary">
        Nothing to show here yet.{' '}
        <Link href={roadmapLink()}>Suggest a feature</Link>
      </Text>
    );
  }

  return (
    <ul className={styles.list}>
      {shown.map(({ id, title, status, votes, hasVoted }) => (
        <li key={id} className={styles.row}>
          {/* A sibling of the link, not a child, so voting never navigates */}
          <Button
            size="small"
            variant="tertiary"
            className={styles.vote}
            aria-pressed={hasVoted}
            aria-label={`${
              hasVoted ? 'Remove vote from' : 'Vote for'
            } ${title}, ${votes} ${votes === 1 ? 'vote' : 'votes'}`}
            onPress={() => handleVote(id, hasVoted)}
            iconStart={hasVoted ? <RiThumbUpFill /> : <RiThumbUpLine />}
          >
            {votes}
          </Button>
          <Link
            href={`${roadmapLink()}?feature=${encodeURIComponent(id)}`}
            color="primary"
            truncate
            title={title}
            className={styles.link}
          >
            {title}
          </Link>
          <Flex align="center" gap="2" className={styles.status}>
            <span
              className={styles.statusDot}
              style={{ backgroundColor: statusColors[status] }}
            />
            <Text variant="body-small" color="secondary">
              {status}
            </Text>
          </Flex>
        </li>
      ))}
    </ul>
  );
};

/**
 * Home page card content: a compact list of roadmap features. The props are
 * the per-widget settings saved from the home page settings dialog.
 */
export const Content = (props: RoadmapHomeWidgetSettings) => (
  <QueryClientProvider client={queryClient}>
    <FeatureList {...props} />
  </QueryClientProvider>
);

export const Actions = () => {
  const roadmapLink = useRouteRef(rootRouteRef);
  return (
    <ButtonLink
      href={roadmapLink()}
      variant="tertiary"
      size="small"
      className={styles.action}
    >
      View full roadmap
    </ButtonLink>
  );
};
