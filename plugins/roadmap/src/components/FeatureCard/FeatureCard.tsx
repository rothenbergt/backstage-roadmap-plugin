import { Card, Flex, Text } from '@backstage/ui';
import { MarkdownContent } from '@backstage/core-components';
import { VoteButton } from '../VoteButton/VoteButton';
import { formatRelativeTime } from '../../features/details/dateUtils';
import {
  Feature,
  humanizeUserMentions,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import styles from './FeatureCard.module.css';

type FeatureCardProps = {
  feature: Feature & { hasVoted: boolean };
  onClick: () => void;
};

export const FeatureCard = ({ feature, onClick }: FeatureCardProps) => {
  const { id, title, description, votes, hasVoted, createdAt } = feature;
  const age = formatRelativeTime(createdAt);

  return (
    // Pressing anywhere on the card opens the details, except on the vote
    // button, which the card leaves alone.
    <Card
      aria-label={title}
      onPress={onClick}
      label={`View details for ${title}`}
    >
      <Flex align="center" gap="3">
        <VoteButton
          featureId={id}
          title={title}
          hasVoted={hasVoted}
          voteCount={votes}
        />
        <Flex direction="column" gap="1" className={styles.content}>
          <Text as="h3" variant="body-medium" weight="bold" truncate>
            {title}
          </Text>
          {description?.trim() ? (
            <MarkdownContent
              content={humanizeUserMentions(description)}
              className={styles.description}
            />
          ) : null}
          {age ? (
            <Text variant="body-x-small" color="secondary">
              {age}
            </Text>
          ) : null}
        </Flex>
      </Flex>
    </Card>
  );
};
