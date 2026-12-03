import { ReactElement } from 'react';
import { Badge } from '@backstage/ui';
import {
  RiCalendarEventLine,
  RiCheckboxCircleLine,
  RiCloseCircleLine,
  RiCodeLine,
  RiLightbulbLine,
} from '@remixicon/react';
import { FeatureStatus } from '@rothenbergt/backstage-plugin-roadmap-common';
import styles from './StatusChip.module.css';

// In Progress has no matching status colour in the theme, so it keeps the
// plain badge look.
const STATUS_STYLE: Record<
  FeatureStatus,
  { icon: ReactElement; className?: string }
> = {
  [FeatureStatus.Suggested]: {
    icon: <RiLightbulbLine />,
    className: styles.suggested,
  },
  [FeatureStatus.Planned]: {
    icon: <RiCalendarEventLine />,
    className: styles.planned,
  },
  [FeatureStatus.InProgress]: { icon: <RiCodeLine /> },
  [FeatureStatus.Completed]: {
    icon: <RiCheckboxCircleLine />,
    className: styles.completed,
  },
  [FeatureStatus.Declined]: {
    icon: <RiCloseCircleLine />,
    className: styles.declined,
  },
};

type StatusChipProps = {
  status: FeatureStatus;
  size?: 'small' | 'medium';
};

export const StatusChip = ({ status, size = 'small' }: StatusChipProps) => {
  const { icon, className } = STATUS_STYLE[status] ?? {
    icon: <RiLightbulbLine />,
  };
  return (
    <Badge size={size} icon={icon} className={className}>
      {status}
    </Badge>
  );
};
