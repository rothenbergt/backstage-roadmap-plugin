import { ToggleButton } from '@backstage/ui';
import { RiArrowUpSLine } from '@remixicon/react';
import { useToggleVote } from '../../hooks';
import styles from './VoteButton.module.css';

type VoteButtonProps = {
  featureId: string;
  /** Feature title, read out with the vote count. */
  title: string;
  hasVoted: boolean;
  voteCount: number;
  size?: 'small' | 'medium';
};

export const VoteButton = ({
  featureId,
  title,
  hasVoted,
  voteCount,
  size = 'small',
}: VoteButtonProps) => {
  const { mutate: toggleVote, isPending } = useToggleVote();

  return (
    <ToggleButton
      size={size}
      className={styles.vote}
      isSelected={hasVoted}
      // Ignore presses while a toggle is in flight so a double click cannot
      // race two overlapping requests. The button stays enabled, so it
      // keeps keyboard focus.
      onChange={() => {
        if (!isPending) {
          toggleVote(featureId);
        }
      }}
      aria-label={`${
        hasVoted ? 'Remove vote from' : 'Vote for'
      } ${title}, ${voteCount} ${voteCount === 1 ? 'vote' : 'votes'}`}
      iconStart={<RiArrowUpSLine />}
    >
      {voteCount}
    </ToggleButton>
  );
};
