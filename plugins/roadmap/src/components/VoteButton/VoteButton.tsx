import { ToggleButton, Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiArrowUpSLine } from '@remixicon/react';
import { useToggleVote } from '../../hooks';
import styles from './VoteButton.module.css';

type VoteButtonProps = {
  featureId: string;
  hasVoted: boolean;
  voteCount: number;
  size?: 'small' | 'medium';
};

export const VoteButton = ({
  featureId,
  hasVoted,
  voteCount,
  size = 'small',
}: VoteButtonProps) => {
  const { mutate: toggleVote, isPending } = useToggleVote();

  return (
    <TooltipTrigger>
      <ToggleButton
        size={size}
        className={styles.vote}
        isSelected={hasVoted}
        onChange={() => toggleVote(featureId)}
        aria-label={hasVoted ? 'Remove vote' : 'Add vote'}
        // Ignore clicks while a toggle is in flight so a double click cannot
        // race two overlapping requests
        isDisabled={isPending}
        iconStart={<RiArrowUpSLine />}
      >
        {voteCount}
      </ToggleButton>
      <Tooltip>{hasVoted ? 'Remove your vote' : 'Upvote this feature'}</Tooltip>
    </TooltipTrigger>
  );
};
