import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Button,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Text,
  TextField,
} from '@backstage/ui';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { useCreateFeature } from '../../hooks';
import { MentionTextField, StatusChip, VoteButton } from '../../components';
import { useSimilarFeatures } from './useSimilarFeatures';
import { humanizeUserMentions } from '@rothenbergt/backstage-plugin-roadmap-common';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '../limits';
import styles from './CreateFeatureModal.module.css';

type CreateFeatureModalProps = {
  open: boolean;
  onClose: () => void;
};

export const CreateFeatureModal = ({
  open,
  onClose,
}: CreateFeatureModalProps) => {
  const toastApi = useApi(coreApis.toast);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  // Clicking a similar suggestion expands it in place instead of opening
  // the details drawer, so the user never loses the form they are filling in
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { mutate: createFeature, isPending, error } = useCreateFeature();
  const similarFeatures = useSimilarFeatures(title);

  useEffect(() => {
    if (error) {
      toastApi.post({
        title: `Failed to create feature: ${
          error instanceof Error ? error.message : String(error)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [error, toastApi]);

  // The component stays mounted while the dialog is hidden, so a dismissal
  // keeps the draft and reopening picks up right where the user left off.
  // Only an explicit cancel or a successful submit clears the fields.
  const resetForm = () => {
    setTitle('');
    setDescription('');
    setExpandedId(null);
  };

  const handleCancel = () => {
    resetForm();
    onClose();
  };

  // Set as soon as a submit starts. The mutation's pending flag only updates
  // on the next render, which is too late to stop a fast double click.
  const submitting = useRef(false);

  const handleSubmit = (event?: FormEvent) => {
    event?.preventDefault();
    if (submitting.current || !title.trim() || !description.trim()) {
      return;
    }
    submitting.current = true;
    createFeature(
      { title: title.trim(), description: description.trim() },
      {
        onSettled: () => {
          submitting.current = false;
        },
        onSuccess: () => {
          toastApi.post({
            title: 'Feature suggestion submitted successfully!',
            status: 'success',
            timeout: 5000,
          });
          resetForm();
          onClose();
        },
      },
    );
  };

  return (
    <Dialog
      isOpen={open}
      onOpenChange={isOpen => !isOpen && onClose()}
      width={560}
    >
      <DialogHeader>Suggest a Feature</DialogHeader>

      <DialogBody>
        {/* A form, so Enter in the title field submits */}
        <form onSubmit={handleSubmit}>
          <Flex direction="column" gap="4">
            <TextField
              id="create-feature-title"
              label="Title"
              value={title}
              onChange={setTitle}
              isRequired
              isDisabled={isPending}
              maxLength={TITLE_MAX_LENGTH}
              // The dialog is this form, so start in its first field.
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
            />

            {similarFeatures.length > 0 && (
              <Flex direction="column" gap="2">
                <Text variant="body-small" color="secondary">
                  Looks similar to existing suggestions. Vote instead?
                </Text>
                {similarFeatures.map(feature => (
                  <Flex direction="column" gap="1" key={feature.id}>
                    <Flex align="center" gap="2">
                      <VoteButton
                        featureId={feature.id}
                        title={feature.title}
                        hasVoted={feature.hasVoted}
                        voteCount={feature.votes}
                      />
                      {/* Expands in place, so the form being filled in stays put */}
                      <Button
                        variant="tertiary"
                        className={styles.similarTitle}
                        onPress={() =>
                          setExpandedId(current =>
                            current === feature.id ? null : feature.id,
                          )
                        }
                        aria-expanded={expandedId === feature.id}
                      >
                        <Text truncate>{feature.title}</Text>
                      </Button>
                      <StatusChip status={feature.status} />
                    </Flex>
                    {expandedId === feature.id && (
                      <Text
                        as="p"
                        variant="body-small"
                        color="secondary"
                        className={styles.similarDescription}
                      >
                        {humanizeUserMentions(feature.description)}
                      </Text>
                    )}
                  </Flex>
                ))}
              </Flex>
            )}

            <MentionTextField
              id="create-feature-description"
              label="Description"
              value={description}
              onChange={setDescription}
              maxLength={DESCRIPTION_MAX_LENGTH}
              minRows={4}
              required
              disabled={isPending}
              placeholder="Describe the feature and why it would be valuable, or type @ to mention someone"
            />

            <Text variant="body-small" color="secondary">
              Your suggestion will be visible to all users. The team will review
              it and may update its status.
            </Text>
          </Flex>
        </form>
      </DialogBody>

      <DialogFooter>
        <Button
          variant="secondary"
          onPress={handleCancel}
          isDisabled={isPending}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          onPress={() => handleSubmit()}
          isDisabled={isPending || !title.trim() || !description.trim()}
        >
          {isPending ? 'Submitting...' : 'Submit'}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};
