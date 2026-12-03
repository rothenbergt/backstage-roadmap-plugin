import { useMemo, useState } from 'react';
import { ButtonBase, Typography, alpha } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { Skeleton } from '@material-ui/lab';
import ThumbUpIcon from '@material-ui/icons/ThumbUp';
import ThumbUpOutlinedIcon from '@material-ui/icons/ThumbUpOutlined';
import {
  Link,
  LinkButton,
  ResponseErrorPanel,
} from '@backstage/core-components';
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

const useStyles = makeStyles(theme => ({
  list: {
    listStyle: 'none',
    padding: 0,
    // Pull the rows out so their text lines up with the card title while the
    // hover background still has some room around it
    margin: theme.spacing(0, -1),
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    padding: theme.spacing(0.5),
    borderRadius: 8,
    transition: 'background-color 0.15s ease',
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  vote: {
    flexShrink: 0,
    minWidth: 56,
    justifyContent: 'flex-start',
    gap: theme.spacing(0.75),
    padding: theme.spacing(0.75, 1),
    borderRadius: 6,
    color: theme.palette.text.secondary,
    fontFamily: theme.typography.fontFamily,
    fontSize: '0.8rem',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
    transition: 'color 0.15s ease, background-color 0.15s ease',
    '&:hover, &.Mui-focusVisible': {
      color: theme.palette.primary.main,
      backgroundColor: alpha(theme.palette.primary.main, 0.1),
    },
  },
  voted: {
    color: theme.palette.primary.main,
  },
  voteIcon: {
    fontSize: '1rem',
  },
  link: {
    flex: 1,
    minWidth: 0,
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    padding: theme.spacing(0.75, 1, 0.75, 0.5),
    borderRadius: 6,
    color: theme.palette.text.primary,
    '&:hover': {
      textDecoration: 'none',
    },
  },
  title: {
    flex: 1,
    minWidth: 0,
    fontWeight: 500,
  },
  status: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    // Fixed width so the dots line up in a column across rows
    width: 92,
    flexShrink: 0,
    color: theme.palette.text.secondary,
    fontFamily: theme.typography.fontFamily,
    fontSize: '0.75rem',
    whiteSpace: 'nowrap',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
  },
  skeletonRow: {
    display: 'flex',
    gap: theme.spacing(2),
    padding: theme.spacing(1.25, 1.5),
  },
  empty: {
    padding: theme.spacing(2, 0),
    textAlign: 'center',
  },
  action: {
    marginLeft: 'auto',
  },
}));

const FeatureList = (props: RoadmapHomeWidgetSettings) => {
  const {
    statuses = DEFAULT_WIDGET_SETTINGS.statuses,
    sort = DEFAULT_WIDGET_SETTINGS.sort,
    limit = DEFAULT_WIDGET_SETTINGS.limit,
  } = props;
  const classes = useStyles();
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
    setVotedBefore(prev => (id in prev ? prev : { ...prev, [id]: hasVoted }));
    toggleVote(id);
  };

  if (isLoading) {
    return (
      <div aria-busy="true">
        {Array.from({ length: Math.min(limit, 5) }, (_, i) => (
          <div key={i} className={classes.skeletonRow}>
            <Skeleton variant="text" width={32} />
            <Skeleton variant="text" style={{ flex: 1 }} />
            <Skeleton variant="text" width={72} />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <ResponseErrorPanel error={error} />;
  }

  if (shown.length === 0) {
    return (
      <Typography
        variant="body2"
        color="textSecondary"
        className={classes.empty}
      >
        Nothing to show here yet.{' '}
        <Link to={roadmapLink()}>Suggest a feature</Link>
      </Typography>
    );
  }

  return (
    <ul className={classes.list}>
      {shown.map(({ id, title, status, votes, hasVoted }) => (
        <li key={id} className={classes.row}>
          {/* A sibling of the link, not a child, so voting never navigates */}
          <ButtonBase
            className={`${classes.vote} ${hasVoted ? classes.voted : ''}`}
            onClick={() => handleVote(id, hasVoted)}
            aria-label={`${
              hasVoted ? 'Remove vote from' : 'Vote for'
            } ${title}, ${votes} votes`}
            aria-pressed={hasVoted}
            // Ignore clicks while a toggle is in flight so a double click
            // cannot race two overlapping requests
            disabled={isPending}
            disableRipple
          >
            {hasVoted ? (
              <ThumbUpIcon className={classes.voteIcon} />
            ) : (
              <ThumbUpOutlinedIcon className={classes.voteIcon} />
            )}
            {votes}
          </ButtonBase>
          <Link
            to={`${roadmapLink()}?feature=${encodeURIComponent(id)}`}
            className={classes.link}
          >
            <Typography
              component="span"
              variant="body2"
              noWrap
              title={title}
              className={classes.title}
            >
              {title}
            </Typography>
            <span className={classes.status}>
              <span
                className={classes.statusDot}
                style={{ backgroundColor: statusColors[status] }}
              />
              {status}
            </span>
          </Link>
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
  const classes = useStyles();
  const roadmapLink = useRouteRef(rootRouteRef);
  return (
    <LinkButton
      to={roadmapLink()}
      color="primary"
      size="small"
      className={classes.action}
    >
      View full roadmap
    </LinkButton>
  );
};
