import { useState, useEffect, useRef } from 'react';
import { useComments, useAddComment, useDeleteComment } from '../../hooks';
import { MentionMarkdown, MentionTextField } from '../../components';
import { formatDateUTC } from './dateUtils';
import {
  Avatar,
  Button,
  ButtonIcon,
  Dialog,
  DialogBody,
  DialogFooter,
  DialogHeader,
  Flex,
  Text,
} from '@backstage/ui';
import { RiDeleteBinLine, RiSendPlaneLine } from '@remixicon/react';
import { Progress } from '@backstage/core-components';
import { parseEntityRef } from '@backstage/catalog-model';
import { coreApis, useApi } from '@backstage/frontend-plugin-api';
import { EntityRefLink } from '@backstage/plugin-catalog-react';
import styles from './CommentSection.module.css';

type CommentSectionProps = {
  featureId: string;
  /** When true, show admin delete controls (database datasource only). */
  canDeleteComments?: boolean;
};

export const CommentSection = ({
  featureId,
  canDeleteComments = false,
}: CommentSectionProps) => {
  const toastApi = useApi(coreApis.toast);
  const { data: comments, isLoading, error } = useComments(featureId);
  const {
    mutate: addComment,
    isPending: isSubmitting,
    error: submitError,
  } = useAddComment(featureId);
  const {
    mutate: deleteComment,
    isPending: isDeleting,
    error: deleteError,
    variables: deletingCommentId,
  } = useDeleteComment(featureId);
  const [commentText, setCommentText] = useState('');
  const [textError, setTextError] = useState('');
  const [deleteDialogCommentId, setDeleteDialogCommentId] = useState<
    string | null
  >(null);
  const maxCommentLength = 1000;
  const rootRef = useRef<HTMLDivElement>(null);
  const refocusField = useRef(false);
  // Set as soon as a post starts. The pending flag only updates on the next
  // render, which is too late to stop a double click. It is released once
  // the field has been emptied, so the old text cannot be posted again.
  const posting = useRef(false);
  useEffect(() => {
    posting.current = false;
  }, [commentText]);

  // After posting, go back to the field, ready for the next comment. The
  // field is disabled while the request runs, so wait until it is done.
  useEffect(() => {
    if (!isSubmitting && refocusField.current) {
      refocusField.current = false;
      rootRef.current?.querySelector('textarea')?.focus();
    }
  }, [isSubmitting]);

  // Show alert when error changes
  useEffect(() => {
    if (error) {
      toastApi.post({
        title: `Failed to load comments: ${
          error instanceof Error ? error.message : String(error)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [error, toastApi]);

  // Show alert when submit error changes
  useEffect(() => {
    if (submitError) {
      toastApi.post({
        title: `Failed to add comment: ${
          submitError instanceof Error
            ? submitError.message
            : String(submitError)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [submitError, toastApi]);

  useEffect(() => {
    if (deleteError) {
      toastApi.post({
        title: `Failed to delete comment: ${
          deleteError instanceof Error
            ? deleteError.message
            : String(deleteError)
        }`,
        status: 'danger',
        timeout: 5000,
      });
    }
  }, [deleteError, toastApi]);

  const handleChange = (newText: string) => {
    setCommentText(newText);

    // Clear error when typing
    if (textError) {
      setTextError('');
    }
  };

  const validateComment = () => {
    if (!commentText.trim()) {
      setTextError('Comment cannot be empty');
      return false;
    }

    if (commentText.length > maxCommentLength) {
      setTextError(
        `Comment is too long (maximum ${maxCommentLength} characters)`,
      );
      return false;
    }

    return true;
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (posting.current || !validateComment()) {
      return;
    }

    posting.current = true;
    addComment(commentText, {
      onError: () => {
        posting.current = false;
      },
      onSuccess: () => {
        toastApi.post({
          title: 'Comment added successfully!',
          status: 'success',
          timeout: 5000,
        });
        setCommentText('');
        refocusField.current = true;
      },
    });
  };

  const formatDate = (dateString: string) => {
    return formatDateUTC(dateString);
  };

  const renderCommentContent = () => {
    if (isLoading) {
      return <Progress />;
    }

    if (comments?.length) {
      return (
        <Flex role="list" direction="column" gap="3">
          {comments.map(comment => (
            <Flex
              role="listitem"
              direction="column"
              gap="2"
              key={comment.id}
              className={styles.comment}
            >
              <Flex align="center" justify="between">
                <Flex align="center" gap="2">
                  <Avatar
                    size="small"
                    purpose="decoration"
                    src=""
                    name={comment.author.split('/').pop() || comment.author}
                  />
                  <Text variant="body-medium" weight="bold">
                    <EntityRefLink
                      entityRef={parseEntityRef(comment.author, {
                        defaultKind: 'user',
                        defaultNamespace: 'default',
                      })}
                      defaultKind="user"
                    />
                  </Text>
                  <Text variant="body-small" color="secondary">
                    {formatDate(comment.createdAt)}
                  </Text>
                </Flex>
                {canDeleteComments && (
                  <ButtonIcon
                    size="small"
                    variant="tertiary"
                    aria-label="Delete comment"
                    icon={<RiDeleteBinLine />}
                    isDisabled={isDeleting}
                    isPending={isDeleting && deletingCommentId === comment.id}
                    onPress={() => {
                      // The button goes away with its comment, so hand focus to
                      // the section first. That is where it returns once the
                      // confirmation closes.
                      rootRef.current?.focus();
                      setDeleteDialogCommentId(comment.id);
                    }}
                  />
                )}
              </Flex>

              <MentionMarkdown content={comment.text} />
            </Flex>
          ))}
        </Flex>
      );
    }

    return (
      <Text as="p" variant="body-small" color="secondary">
        No comments yet. Be the first to comment!
      </Text>
    );
  };

  return (
    <Flex
      direction="column"
      gap="4"
      ref={rootRef}
      tabIndex={-1}
      className={styles.root}
    >
      <Flex align="baseline" gap="2">
        <Text as="h3" variant="title-x-small">
          Comments
        </Text>
        {comments?.length ? (
          <Text variant="body-small" color="secondary">
            ({comments.length})
          </Text>
        ) : null}
      </Flex>

      <form onSubmit={handleSubmit}>
        <Flex direction="column" gap="2">
          <MentionTextField
            id="add-comment"
            label="Add a comment"
            minRows={3}
            value={commentText}
            onChange={handleChange}
            maxLength={maxCommentLength}
            error={!!textError}
            helperText={textError}
            disabled={isSubmitting}
            placeholder="Share your thoughts or type @ to mention someone..."
          />
          <Flex align="center" justify="end" gap="3">
            <Text
              variant="body-small"
              color="secondary"
              className={styles.counter}
            >
              {commentText.length}/{maxCommentLength}
            </Text>
            <Button
              type="submit"
              variant="primary"
              // Stays enabled so it keeps keyboard focus. Submitting empty
              // text is rejected with a message under the field.
              isPending={isSubmitting}
              iconEnd={<RiSendPlaneLine />}
            >
              {isSubmitting ? 'Posting...' : 'Post Comment'}
            </Button>
          </Flex>
        </Flex>
      </form>

      {renderCommentContent()}

      <Dialog
        isOpen={Boolean(deleteDialogCommentId)}
        onOpenChange={isOpen =>
          !isOpen && !isDeleting && setDeleteDialogCommentId(null)
        }
      >
        <DialogHeader>Delete comment?</DialogHeader>
        <DialogBody>
          <Text>
            This permanently removes the comment. This cannot be undone.
          </Text>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="secondary"
            onPress={() => setDeleteDialogCommentId(null)}
            isDisabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            destructive
            isDisabled={isDeleting || !deleteDialogCommentId}
            onPress={() => {
              if (!deleteDialogCommentId) {
                return;
              }
              deleteComment(deleteDialogCommentId, {
                onSuccess: () => {
                  setDeleteDialogCommentId(null);
                  toastApi.post({
                    title: 'Comment deleted',
                    status: 'success',
                    timeout: 5000,
                  });
                },
              });
            }}
          >
            {isDeleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogFooter>
      </Dialog>
    </Flex>
  );
};
