import { useEffect, useRef, useState, useCallback } from 'react';
import {
  useFeature,
  useUpdateFeatureStatus,
  useAdminStatus,
  useUpdateFeatureDetails,
  useDeleteFeature,
  useBoardConfig,
} from '../../hooks';
import { CommentSection } from './CommentSection';
import {
  MentionMarkdown,
  MentionTextField,
  StatusChip,
  VoteButton,
} from '../../components';
import { formatDateUTC } from './dateUtils';
import {
  Button,
  ButtonIcon,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Select,
  Text,
  TextField,
  Tooltip,
  TooltipTrigger,
} from '@backstage/ui';
import { RiDeleteBinLine, RiPencilLine } from '@remixicon/react';
import {
  FeatureStatus,
  RoadmapUiCapabilities,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { parseEntityRef, stringifyEntityRef } from '@backstage/catalog-model';
import { Progress, ResponseErrorPanel } from '@backstage/core-components';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import { DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '../limits';
import styles from './FeatureDetailsDrawer.module.css';

type FeatureDetailsDrawerProps = {
  featureId: string;
  open: boolean;
  onClose: () => void;
  capabilities?: RoadmapUiCapabilities;
};

const defaultCapabilities: RoadmapUiCapabilities = {
  retentionFiltering: false,
  includeBeyondRetentionQuery: false,
  adminEditTitleDescription: false,
  adminDeleteFeature: false,
  adminDeleteComment: false,
  creatorEditDeleteSuggested: false,
  adminReorder: false,
};

function entityRefsEqual(a: string, b: string | undefined): boolean {
  if (!b) {
    return false;
  }
  try {
    const opts = { defaultKind: 'user' as const, defaultNamespace: 'default' };
    return (
      stringifyEntityRef(parseEntityRef(a, opts)) ===
      stringifyEntityRef(parseEntityRef(b, opts))
    );
  } catch {
    return a === b;
  }
}

export const FeatureDetailsDrawer = ({
  featureId,
  open,
  onClose,
  capabilities: capabilitiesProp,
}: FeatureDetailsDrawerProps) => {
  const toastApi = useApi(coreApis.toast);
  const identityApi = useApi(coreApis.identity);
  const caps = capabilitiesProp ?? defaultCapabilities;
  const [userEntityRef, setUserEntityRef] = useState<string | undefined>();
  const [editingDetails, setEditingDetails] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);

  // Save and Cancel go away with the edit form, so put focus back on the
  // edit button that opened it.
  useEffect(() => {
    if (wasEditing.current && !editingDetails) {
      editButtonRef.current?.focus();
    }
    wasEditing.current = editingDetails;
  }, [editingDetails]);
  const [titleDraft, setTitleDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const { data: isAdmin = false } = useAdminStatus();
  const { data: boardConfig } = useBoardConfig();
  const {
    mutate: updateStatus,
    isPending: isUpdating,
    error: updateError,
    isSuccess: isUpdateSuccess,
    data: updatedFeature,
  } = useUpdateFeatureStatus();
  const {
    mutate: updateDetails,
    isPending: isSavingDetails,
    error: updateDetailsError,
  } = useUpdateFeatureDetails();
  const {
    mutate: deleteFeature,
    isPending: isDeletingFeature,
    isSuccess: isFeatureDeleted,
    error: deleteFeatureError,
  } = useDeleteFeature();
  // Once a delete is under way the feature is not loaded again. A refresh
  // would only find it gone and report an error while the drawer closes.
  const {
    data: feature,
    isLoading,
    error,
  } = useFeature(featureId, !isDeletingFeature && !isFeatureDeleted);

  useEffect(() => {
    identityApi.getBackstageIdentity().then(identity => {
      setUserEntityRef(identity.userEntityRef);
    });
  }, [identityApi]);

  const beginEditDetails = useCallback(() => {
    if (!feature) {
      return;
    }
    setTitleDraft(feature.title);
    setDescriptionDraft(feature.description);
    setDetailsError('');
    setEditingDetails(true);
  }, [feature]);

  useEffect(() => {
    if (!open) {
      setEditingDetails(false);
      setDetailsError('');
      setDeleteDialogOpen(false);
    }
  }, [open]);

  // Show alert when error occurs
  useEffect(() => {
    if (error) {
      toastApi.post({
        title: `Failed to load feature: ${
          error instanceof Error ? error.message : String(error)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [error, toastApi]);

  // Show alert when update error occurs
  useEffect(() => {
    if (updateError) {
      toastApi.post({
        title: `Failed to update feature status: ${
          updateError instanceof Error
            ? updateError.message
            : String(updateError)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [updateError, toastApi]);

  useEffect(() => {
    if (updateDetailsError) {
      toastApi.post({
        title: `Failed to save feature: ${
          updateDetailsError instanceof Error
            ? updateDetailsError.message
            : String(updateDetailsError)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [updateDetailsError, toastApi]);

  useEffect(() => {
    if (deleteFeatureError) {
      toastApi.post({
        title: `Failed to delete feature: ${
          deleteFeatureError instanceof Error
            ? deleteFeatureError.message
            : String(deleteFeatureError)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [deleteFeatureError, toastApi]);

  // Show success message when status is updated
  useEffect(() => {
    if (isUpdateSuccess && updatedFeature && boardConfig) {
      const column = boardConfig.columns.find(
        c => c.status === updatedFeature.status,
      );
      const statusTitle = column?.title ?? updatedFeature.status;
      toastApi.post({
        title: `Feature status updated to ${statusTitle}`,
        status: 'success',
        timeout: 5000,
      });
    }
  }, [isUpdateSuccess, updatedFeature, toastApi, boardConfig]);

  const formatDate = (dateString: string) => {
    return formatDateUTC(dateString);
  };

  const renderDrawerContent = () => {
    if (isLoading) {
      return (
        <>
          <DialogHeader>Feature details</DialogHeader>
          <DialogBody>
            <Progress />
          </DialogBody>
        </>
      );
    }

    if (error) {
      return (
        <>
          <DialogHeader>Feature details</DialogHeader>
          <DialogBody>
            <ResponseErrorPanel
              error={error instanceof Error ? error : new Error(String(error))}
            />
          </DialogBody>
        </>
      );
    }

    if (!feature) {
      return (
        <>
          <DialogHeader>Feature details</DialogHeader>
          <DialogBody>
            <Text>Feature not found</Text>
          </DialogBody>
        </>
      );
    }

    const isAuthor = entityRefsEqual(feature.author, userEntityRef);
    const canEditDetails =
      (isAdmin && caps.adminEditTitleDescription) ||
      (caps.creatorEditDeleteSuggested &&
        feature.status === FeatureStatus.Suggested &&
        isAuthor);
    const canDeleteFeature =
      (isAdmin && caps.adminDeleteFeature) ||
      (caps.creatorEditDeleteSuggested &&
        feature.status === FeatureStatus.Suggested &&
        isAuthor);

    const handleSaveDetails = () => {
      const title = titleDraft.trim();
      if (!title) {
        setDetailsError('Title is required');
        return;
      }
      setDetailsError('');
      updateDetails(
        { id: featureId, fields: { title, description: descriptionDraft } },
        {
          onSuccess: () => {
            setEditingDetails(false);
            toastApi.post({
              title: 'Feature updated',
              status: 'success',
              timeout: 5000,
            });
          },
        },
      );
    };

    const runDeleteFeature = () => {
      deleteFeature(featureId, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          toastApi.post({
            title: 'Feature deleted',
            status: 'success',
            timeout: 5000,
          });
          onClose();
        },
      });
    };

    return (
      <>
        <DialogHeader>{feature.title}</DialogHeader>
        <DialogBody>
          <Flex direction="column" gap="4">
            {editingDetails ? (
              <>
                <TextField
                  id="edit-feature-title"
                  label="Title"
                  value={titleDraft}
                  onChange={setTitleDraft}
                  maxLength={TITLE_MAX_LENGTH}
                  isInvalid={Boolean(detailsError)}
                  aria-describedby={
                    detailsError ? 'edit-feature-title-error' : undefined
                  }
                  isDisabled={isSavingDetails}
                  // Editing starts in the title field.
                  // eslint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus
                />
                {detailsError && (
                  <Text
                    id="edit-feature-title-error"
                    as="p"
                    variant="body-small"
                    color="danger"
                  >
                    {detailsError}
                  </Text>
                )}
                <MentionTextField
                  id="edit-feature-description"
                  label="Description"
                  minRows={4}
                  value={descriptionDraft}
                  onChange={setDescriptionDraft}
                  maxLength={DESCRIPTION_MAX_LENGTH}
                  disabled={isSavingDetails}
                />
                <Flex gap="2">
                  <Button
                    variant="primary"
                    isDisabled={isSavingDetails}
                    onPress={handleSaveDetails}
                  >
                    Save
                  </Button>
                  <Button
                    variant="secondary"
                    isDisabled={isSavingDetails}
                    onPress={() => setEditingDetails(false)}
                  >
                    Cancel
                  </Button>
                </Flex>
              </>
            ) : (
              <>
                <Flex align="center" justify="between">
                  <StatusChip status={feature.status} />
                  {canEditDetails && (
                    <TooltipTrigger>
                      <ButtonIcon
                        size="small"
                        variant="tertiary"
                        aria-label="Edit title and description"
                        ref={editButtonRef}
                        icon={<RiPencilLine />}
                        onPress={beginEditDetails}
                      />
                      <Tooltip>Edit title & description</Tooltip>
                    </TooltipTrigger>
                  )}
                </Flex>
                <MentionMarkdown content={feature.description} />
              </>
            )}

            <Text as="div" variant="body-small" color="secondary">
              Suggested by{' '}
              <EntityRefLink
                entityRef={parseEntityRef(feature.author, {
                  defaultKind: 'user',
                  defaultNamespace: 'default',
                })}
                defaultKind="user"
              />
              {' · '}Created {formatDate(feature.createdAt)}
              {feature.createdAt !== feature.updatedAt && (
                <>
                  {' · '}Updated {formatDate(feature.updatedAt)}
                </>
              )}
            </Text>

            <Flex align="center" gap="3" className={styles.voteBox}>
              <VoteButton
                featureId={feature.id}
                title={feature.title}
                hasVoted={feature.hasVoted}
                voteCount={feature.votes}
                size="medium"
              />
              <Text variant="body-small" color="secondary">
                {feature.hasVoted
                  ? 'You voted for this feature'
                  : 'Vote to help prioritize'}
              </Text>

              {((isAdmin && boardConfig) || canDeleteFeature) && (
                <Flex align="end" gap="2" className={styles.adminControls}>
                  {isAdmin && boardConfig && (
                    <Select
                      label="Status"
                      value={feature.status}
                      // Stays enabled while saving so it keeps keyboard
                      // focus, and Escape still closes the drawer.
                      onChange={value =>
                        value &&
                        !isUpdating &&
                        updateStatus({
                          id: featureId,
                          status: value as FeatureStatus,
                        })
                      }
                      // A hidden column is offered only to the features
                      // that are in it, so their status still shows.
                      options={boardConfig.columns
                        .filter(
                          col => col.visible || col.status === feature.status,
                        )
                        .map(col => ({ id: col.status, label: col.title }))}
                    />
                  )}
                  {canDeleteFeature && (
                    <TooltipTrigger>
                      <ButtonIcon
                        variant="tertiary"
                        aria-label="Delete feature"
                        icon={<RiDeleteBinLine />}
                        isDisabled={isDeletingFeature || editingDetails}
                        onPress={() => setDeleteDialogOpen(true)}
                      />
                      <Tooltip>Delete feature</Tooltip>
                    </TooltipTrigger>
                  )}
                </Flex>
              )}
            </Flex>

            <hr className={styles.divider} />

            <CommentSection
              featureId={featureId}
              canDeleteComments={Boolean(isAdmin && caps.adminDeleteComment)}
            />
          </Flex>
        </DialogBody>

        <Dialog
          isOpen={deleteDialogOpen}
          onOpenChange={isOpen =>
            !isOpen && !isDeletingFeature && setDeleteDialogOpen(false)
          }
        >
          <DialogHeader>Delete feature?</DialogHeader>
          <DialogBody>
            <Text>
              This removes the feature and its comments. This cannot be undone.
            </Text>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="secondary"
              onPress={() => setDeleteDialogOpen(false)}
              isDisabled={isDeletingFeature}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              destructive
              isDisabled={isDeletingFeature}
              onPress={runDeleteFeature}
            >
              {isDeletingFeature ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </Dialog>
      </>
    );
  };

  return (
    <Dialog
      isOpen={open}
      onOpenChange={isOpen => !isOpen && onClose()}
      className={styles.drawer}
      width={560}
    >
      {renderDrawerContent()}
    </Dialog>
  );
};
