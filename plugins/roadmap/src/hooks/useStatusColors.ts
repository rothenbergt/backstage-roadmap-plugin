import { FeatureStatus } from '@rothenbergt/backstage-plugin-roadmap-common';

// Backstage UI theme tokens, so the colours follow the app's theme.
const STATUS_COLORS: Record<FeatureStatus, string> = {
  [FeatureStatus.Suggested]: 'var(--bui-fg-warning)',
  [FeatureStatus.Planned]: 'var(--bui-fg-announcement)',
  [FeatureStatus.InProgress]: 'var(--bui-fg-secondary)',
  [FeatureStatus.Completed]: 'var(--bui-fg-positive)',
  [FeatureStatus.Declined]: 'var(--bui-fg-negative)',
};

/**
 * Theme colour for each status, used for the status dots on the board and
 * the home page widget.
 */
export const useStatusColors = (): Record<FeatureStatus, string> =>
  STATUS_COLORS;
