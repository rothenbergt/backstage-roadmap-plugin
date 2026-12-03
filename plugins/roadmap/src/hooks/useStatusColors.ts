import { useTheme } from '@material-ui/core/styles';
import { FeatureStatus } from '@rothenbergt/backstage-plugin-roadmap-common';

/**
 * Theme colour for each status, used for the status dots on the board and
 * the home page widget.
 */
export const useStatusColors = (): Record<FeatureStatus, string> => {
  const theme = useTheme();
  return {
    [FeatureStatus.Suggested]: theme.palette.warning.main,
    [FeatureStatus.Planned]: theme.palette.info.main,
    [FeatureStatus.InProgress]: theme.palette.secondary.main,
    [FeatureStatus.Completed]: theme.palette.success.main,
    [FeatureStatus.Declined]: theme.palette.error.main,
  };
};
