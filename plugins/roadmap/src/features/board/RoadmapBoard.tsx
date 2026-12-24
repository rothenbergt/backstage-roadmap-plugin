import { useMemo, useState, useCallback } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  useFeatures,
  useBoardConfig,
  useAdminStatus,
  useReorderFeatures,
  useRoadmapLiveUpdates,
  useStatusColors,
} from '../../hooks';
import { FeatureCard } from '../../components';
import { FeatureDetailsDrawer } from '../details/FeatureDetailsDrawer';
import { CreateFeatureButton } from '../creation/CreateFeatureButton';
import { ResponseErrorPanel } from '@backstage/core-components';
import {
  ButtonIcon,
  Container,
  Flex,
  Header,
  Skeleton,
  Switch,
  Text,
} from '@backstage/ui';
import { RiArrowDownSLine, RiArrowUpSLine } from '@remixicon/react';
import {
  DEFAULT_ROADMAP_PAGE_SUBTITLE,
  DEFAULT_ROADMAP_PAGE_TITLE,
  Feature,
  FeatureStatus,
  RoadmapBoardColumnResolved,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import styles from './RoadmapBoard.module.css';

// Shown in the header while the board config loads. A non-breaking space
// keeps the header at full height without flashing the default title.
const HEADER_PLACEHOLDER = ' ';

// Marks a details panel that was opened from the board, so closing it can
// step back in history and not leave a second board entry behind.
const OPENED_FROM_BOARD = { fromBoard: true };

type FeatureWithVote = Feature & { hasVoted: boolean };

export const RoadmapBoard = () => {
  const statusColors = useStatusColors();
  const [includeBeyondRetention, setIncludeBeyondRetention] = useState(false);
  const {
    data: boardConfig,
    isLoading: configLoading,
    error: configError,
  } = useBoardConfig();
  const {
    data: features,
    isLoading: featuresLoading,
    error,
  } = useFeatures(includeBeyondRetention);
  const { data: isAdmin } = useAdminStatus();
  // Live board: refetch when the backend broadcasts changes over signals.
  useRoadmapLiveUpdates();
  const { mutate: reorder } = useReorderFeatures();
  // The `feature` search param is the source of truth for the details drawer,
  // so notification and search-result links can deep-link straight to a feature.
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const selectedFeatureId = searchParams.get('feature');

  const visibleColumns = useMemo(() => {
    if (!boardConfig?.columns) return [];
    return boardConfig.columns.filter(c => c.visible);
  }, [boardConfig]);

  const showRetentionToggle =
    boardConfig?.capabilities.includeBeyondRetentionQuery &&
    boardConfig.columns.some(c => c.retentionDays && c.retentionDays > 0);

  const canReorder = Boolean(isAdmin && boardConfig?.capabilities.adminReorder);

  const featuresByStatus = useMemo(() => {
    if (!features) return {} as Record<string, FeatureWithVote[]>;
    return features.reduce((acc, feature) => {
      if (!acc[feature.status]) {
        acc[feature.status] = [];
      }
      acc[feature.status].push(feature);
      return acc;
    }, {} as Record<string, FeatureWithVote[]>);
  }, [features]);

  const handleReorder = useCallback(
    (status: FeatureStatus, orderedIds: string[]) => {
      reorder({ status, orderedIds });
    },
    [reorder],
  );

  const moveInColumn = useCallback(
    (status: FeatureStatus, id: string, dir: 'up' | 'down') => {
      const list = [...(featuresByStatus[status] ?? [])];
      const idx = list.findIndex(f => f.id === id);
      if (idx < 0) return;
      const swap = dir === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= list.length) return;
      const tmp = list[idx];
      list[idx] = list[swap]!;
      list[swap] = tmp!;
      handleReorder(
        status,
        list.map(f => f.id),
      );
      // At the end of the column the pressed button turns disabled and would
      // drop focus, so hand it to the button that still works.
      if (swap === 0 || swap === list.length - 1) {
        const other = swap === 0 ? 'down' : 'up';
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLElement>(
              `[data-reorder-row="${CSS.escape(
                id,
              )}"] [data-reorder="${other}"]`,
            )
            ?.focus(),
        );
      }
    },
    [featuresByStatus, handleReorder],
  );

  const handleFeatureClick = (featureId: string) => {
    setSearchParams(
      prev => {
        const params = new URLSearchParams(prev);
        params.set('feature', featureId);
        return params;
      },
      { state: OPENED_FROM_BOARD },
    );
  };

  const handleDrawerClose = () => {
    if (location.state?.fromBoard) {
      navigate(-1);
      return;
    }
    // Opened from a link, so there is no board entry to go back to.
    setSearchParams(
      prev => {
        const params = new URLSearchParams(prev);
        params.delete('feature');
        return params;
      },
      { replace: true },
    );
  };

  // A backend older than these fields omits them, so always fall back.
  const pageTitle = boardConfig?.title ?? DEFAULT_ROADMAP_PAGE_TITLE;
  const pageSubtitle = boardConfig?.subtitle ?? DEFAULT_ROADMAP_PAGE_SUBTITLE;

  if (configLoading || featuresLoading) {
    return (
      <>
        <Header
          title={boardConfig ? pageTitle : HEADER_PLACEHOLDER}
          description={boardConfig ? pageSubtitle : undefined}
        />
        <Container>
          <div className={styles.board} aria-busy="true">
            {[0, 1, 2, 3].map(i => (
              <div className={styles.column} key={i}>
                <Flex align="center" gap="2" className={styles.columnHeader}>
                  <Skeleton width={90} height={16} />
                </Flex>
                <Flex
                  direction="column"
                  gap="3"
                  className={styles.columnContent}
                >
                  {[0, 1, 2].map(j => (
                    <Skeleton key={j} width="100%" height={72} />
                  ))}
                </Flex>
              </div>
            ))}
          </div>
        </Container>
      </>
    );
  }

  // Only when there is nothing to show. If a refresh in the background
  // fails, the board that is already loaded stays.
  const loadError = (!boardConfig && configError) || (!features && error);
  if (loadError) {
    return (
      <ResponseErrorPanel
        error={
          loadError instanceof Error ? loadError : new Error(String(loadError))
        }
      />
    );
  }

  return (
    <>
      <Header
        title={pageTitle}
        description={pageSubtitle}
        customActions={
          <>
            {showRetentionToggle && (
              <Switch
                label="Show all (including outdated)"
                isSelected={includeBeyondRetention}
                onChange={setIncludeBeyondRetention}
              />
            )}
            <CreateFeatureButton />
          </>
        }
      />
      <Container>
        <div className={styles.board}>
          {visibleColumns.map((col: RoadmapBoardColumnResolved) => {
            const list = featuresByStatus[col.status] ?? [];
            return (
              <div className={styles.column} key={col.status}>
                <Flex align="center" gap="2" className={styles.columnHeader}>
                  <span
                    className={styles.statusDot}
                    style={{ backgroundColor: statusColors[col.status] }}
                  />
                  <Text as="h2" variant="body-medium" weight="bold">
                    {col.title}
                  </Text>
                  <Text
                    variant="body-small"
                    color="secondary"
                    className={styles.count}
                  >
                    {list.length}
                  </Text>
                </Flex>
                <Flex
                  direction="column"
                  gap="3"
                  className={styles.columnContent}
                >
                  {list.map((feature, index) => (
                    <div
                      className={styles.row}
                      key={feature.id}
                      data-reorder-row={feature.id}
                    >
                      {canReorder && (
                        <div className={styles.reorder}>
                          <ButtonIcon
                            size="small"
                            variant="tertiary"
                            aria-label={`Move ${feature.title} up`}
                            data-reorder="up"
                            icon={<RiArrowUpSLine />}
                            isDisabled={index === 0}
                            onPress={() =>
                              moveInColumn(col.status, feature.id, 'up')
                            }
                          />
                          <ButtonIcon
                            size="small"
                            variant="tertiary"
                            aria-label={`Move ${feature.title} down`}
                            data-reorder="down"
                            icon={<RiArrowDownSLine />}
                            isDisabled={index === list.length - 1}
                            onPress={() =>
                              moveInColumn(col.status, feature.id, 'down')
                            }
                          />
                        </div>
                      )}
                      <FeatureCard
                        feature={feature}
                        onClick={() => handleFeatureClick(feature.id)}
                      />
                    </div>
                  ))}
                  {!list.length && (
                    <Text
                      as="p"
                      variant="body-small"
                      color="secondary"
                      className={styles.empty}
                    >
                      {col.status === FeatureStatus.Suggested
                        ? 'No suggestions yet — be the first to suggest a feature!'
                        : 'Nothing here yet'}
                    </Text>
                  )}
                </Flex>
              </div>
            );
          })}
        </div>

        {selectedFeatureId && (
          <FeatureDetailsDrawer
            featureId={selectedFeatureId}
            open={Boolean(selectedFeatureId)}
            onClose={handleDrawerClose}
            capabilities={boardConfig?.capabilities}
          />
        )}
      </Container>
    </>
  );
};
