import { useMemo, useRef, useState, useEffect } from 'react';
import { useComments, useAddComment, useDeleteComment } from '../../hooks';
import { formatDateUTC } from './dateUtils';
import {
  Typography,
  TextField,
  Button,
  Box,
  Avatar,
  Paper,
  List,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Popper,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { MarkdownContent, Progress } from '@backstage/core-components';
import { parseEntityRef } from '@backstage/catalog-model';
import { useApi } from '@backstage/core-plugin-api';
import { toastApiRef } from '@backstage/frontend-plugin-api';
import { catalogApiRef, EntityRefLink } from '@backstage/plugin-catalog-react';
import SendIcon from '@material-ui/icons/Send';
import DeleteOutlineIcon from '@material-ui/icons/DeleteOutline';

type CatalogUser = {
  name: string;
  namespace: string;
  displayName: string;
  picture?: string;
};

type MentionMatch = {
  start: number;
  end: number;
  query: string;
};

const useStyles = makeStyles(theme => ({
  root: {
    marginTop: theme.spacing(2),
  },
  commentForm: {
    marginTop: theme.spacing(2),
    marginBottom: theme.spacing(4),
    position: 'relative',
  },
  commentActions: {
    display: 'flex',
    justifyContent: 'flex-end',
    marginTop: theme.spacing(1),
    position: 'relative',
  },
  commentList: {
    marginTop: theme.spacing(2),
  },
  commentItem: {
    padding: theme.spacing(2),
    marginBottom: theme.spacing(1.5),
    borderRadius: 10,
  },
  commentHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: theme.spacing(1),
  },
  commentAuthor: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  authorAvatar: {
    backgroundColor: theme.palette.primary.main,
    width: 32,
    height: 32,
    fontSize: '0.8rem',
  },
  commentTimestamp: {
    color: theme.palette.text.secondary,
    fontSize: '0.75rem',
    marginLeft: theme.spacing(1),
  },
  noComments: {
    textAlign: 'center',
    padding: theme.spacing(3),
    color: theme.palette.text.secondary,
    borderRadius: 10,
    borderStyle: 'dashed',
  },
  sendButton: {
    marginLeft: theme.spacing(1),
    minWidth: 36,
    width: 36,
    height: 36,
  },
  commentText: {
    marginTop: theme.spacing(1),
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    '& p': {
      margin: 0,
    },
  },
  characterCounter: {
    position: 'absolute',
    right: 0,
    bottom: -24,
    fontSize: '0.75rem',
    color: theme.palette.text.secondary,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'baseline',
  },
  commentCount: {
    color: theme.palette.text.secondary,
    marginLeft: theme.spacing(1),
  },
  mentionList: {
    maxHeight: 280,
    overflowY: 'auto',
    minWidth: 240,
  },
}));

type CommentSectionProps = {
  featureId: string;
  /** When true, show admin delete controls (database datasource only). */
  canDeleteComments?: boolean;
};

export const CommentSection = ({
  featureId,
  canDeleteComments = false,
}: CommentSectionProps) => {
  const classes = useStyles();
  const toastApi = useApi(toastApiRef);
  const catalogApi = useApi(catalogApiRef);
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
  const [mentionMatch, setMentionMatch] = useState<MentionMatch | null>(null);
  const [catalogUsers, setCatalogUsers] = useState<CatalogUser[]>();
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userLookupError, setUserLookupError] = useState<Error>();
  const [highlightedUserIndex, setHighlightedUserIndex] = useState(0);
  const commentInputRef = useRef<HTMLTextAreaElement>(null);
  const usersRequest = useRef<Promise<CatalogUser[]> | null>(null);
  const [deleteDialogCommentId, setDeleteDialogCommentId] = useState<
    string | null
  >(null);
  const maxCommentLength = 1000;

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

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newText = event.target.value;
    if (newText.length <= maxCommentLength) {
      setCommentText(newText);
      setHighlightedUserIndex(0);

      const cursor = event.target.selectionStart ?? newText.length;
      const beforeCursor = newText.slice(0, cursor);
      const match = /(?:^|[\s([{])@([^@\n]*)$/.exec(beforeCursor);
      setMentionMatch(
        match
          ? {
              start: cursor - match[1].length - 1,
              end: cursor,
              query: match[1],
            }
          : null,
      );

      // Clear error when typing
      if (textError) {
        setTextError('');
      }
    }
  };

  useEffect(() => {
    if (!mentionMatch || catalogUsers || usersRequest.current) {
      return;
    }

    setIsLoadingUsers(true);
    setUserLookupError(undefined);
    const request = catalogApi
      .getEntities({
        filter: { kind: 'User' },
        fields: [
          'metadata.name',
          'metadata.namespace',
          'metadata.title',
          'spec.profile.displayName',
          'spec.profile.picture',
        ],
      })
      .then(({ items }) =>
        items.map(entity => {
          const profile = entity.spec?.profile;
          const displayName =
            typeof profile?.displayName === 'string'
              ? profile.displayName
              : entity.metadata.title || entity.metadata.name;

          return {
            name: entity.metadata.name,
            namespace: entity.metadata.namespace || 'default',
            displayName,
            picture:
              typeof profile?.picture === 'string'
                ? profile.picture
                : undefined,
          };
        }),
      );
    usersRequest.current = request;
    request
      .then(
        users => setCatalogUsers(users),
        error => {
          setUserLookupError(
            error instanceof Error ? error : new Error(String(error)),
          );
          usersRequest.current = null;
        },
      )
      .finally(() => setIsLoadingUsers(false));
  }, [catalogApi, catalogUsers, mentionMatch]);

  const matchingUsers = useMemo(() => {
    if (!mentionMatch || !catalogUsers) {
      return [];
    }

    const query = mentionMatch.query.trim().toLocaleLowerCase();
    return catalogUsers
      .filter(
        user =>
          !query ||
          user.name.toLocaleLowerCase().includes(query) ||
          user.displayName.toLocaleLowerCase().includes(query),
      )
      .slice(0, 8);
  }, [catalogUsers, mentionMatch]);

  const insertMention = (user: CatalogUser) => {
    if (!mentionMatch) {
      return;
    }

    const namespacePath =
      user.namespace === 'default'
        ? ''
        : `${encodeURIComponent(user.namespace)}/`;
    const userPath = `/catalog/${namespacePath}user/${encodeURIComponent(
      user.name,
    )}`;
    const label = user.displayName
      .replace(/[\r\n]/g, ' ')
      .replace(/([\\[\]])/g, '\\$1');
    const mention = `[${label}](${userPath})`;
    const suffix = commentText.slice(mentionMatch.end);
    const nextText =
      commentText.slice(0, mentionMatch.start) +
      mention +
      (suffix ? '' : ' ') +
      suffix;

    if (nextText.length > maxCommentLength) {
      setTextError(
        `Comment is too long (maximum ${maxCommentLength} characters)`,
      );
      return;
    }

    setCommentText(nextText);
    setMentionMatch(null);
    setTextError('');
    const cursor =
      commentText.slice(0, mentionMatch.start).length +
      mention.length +
      (suffix ? 0 : 1);
    requestAnimationFrame(() => {
      commentInputRef.current?.setSelectionRange(cursor, cursor);
    });
  };

  const handleCommentKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (!mentionMatch) {
      return;
    }

    if (event.key === 'ArrowDown' && matchingUsers.length > 0) {
      event.preventDefault();
      setHighlightedUserIndex(index => (index + 1) % matchingUsers.length);
    } else if (event.key === 'ArrowUp' && matchingUsers.length > 0) {
      event.preventDefault();
      setHighlightedUserIndex(
        index => (index - 1 + matchingUsers.length) % matchingUsers.length,
      );
    } else if (event.key === 'Enter' && matchingUsers[highlightedUserIndex]) {
      event.preventDefault();
      insertMention(matchingUsers[highlightedUserIndex]);
    } else if (event.key === 'Escape') {
      setMentionMatch(null);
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

    if (!validateComment()) {
      return;
    }

    addComment(commentText, {
      onSuccess: () => {
        toastApi.post({
          title: 'Comment added successfully!',
          status: 'success',
          timeout: 5000,
        });
        setCommentText('');
      },
    });
  };

  const formatDate = (dateString: string) => {
    return formatDateUTC(dateString);
  };

  const getInitials = (name: string) => {
    return name
      .split(/\s+/)
      .map(part => part[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const renderCommentContent = () => {
    if (isLoading) {
      return <Progress />;
    }

    if (comments?.length) {
      return (
        <List className={classes.commentList}>
          {comments.map(comment => (
            <Paper
              key={comment.id}
              className={classes.commentItem}
              variant="outlined"
            >
              <Box className={classes.commentHeader}>
                <Box className={classes.commentAuthor}>
                  <Avatar className={classes.authorAvatar}>
                    {getInitials(
                      comment.author.split('/').pop() || comment.author,
                    )}
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle2">
                      <EntityRefLink
                        entityRef={parseEntityRef(comment.author, {
                          defaultKind: 'user',
                          defaultNamespace: 'default',
                        })}
                        defaultKind="user"
                      />
                      <Typography
                        component="span"
                        variant="caption"
                        className={classes.commentTimestamp}
                      >
                        {formatDate(comment.createdAt)}
                      </Typography>
                    </Typography>
                  </Box>
                </Box>
                {canDeleteComments && (
                  <IconButton
                    size="small"
                    aria-label="Delete comment"
                    disabled={isDeleting}
                    onClick={() => setDeleteDialogCommentId(comment.id)}
                  >
                    {isDeleting && deletingCommentId === comment.id ? (
                      <CircularProgress size={18} />
                    ) : (
                      <DeleteOutlineIcon fontSize="small" />
                    )}
                  </IconButton>
                )}
              </Box>

              <div className={classes.commentText}>
                <MarkdownContent content={comment.text} />
              </div>
            </Paper>
          ))}
        </List>
      );
    }

    return (
      <Paper className={classes.noComments} variant="outlined">
        <Typography variant="body2">
          No comments yet. Be the first to comment!
        </Typography>
      </Paper>
    );
  };

  return (
    <div className={classes.root}>
      <Box className={classes.sectionHeader}>
        <Typography variant="h6">Comments</Typography>
        {comments?.length ? (
          <Typography variant="subtitle2" className={classes.commentCount}>
            ({comments.length})
          </Typography>
        ) : null}
      </Box>

      <Box
        component="form"
        onSubmit={handleSubmit}
        className={classes.commentForm}
      >
        <TextField
          id="add-comment"
          label="Add a comment"
          variant="outlined"
          fullWidth
          multiline
          minRows={3}
          value={commentText}
          onChange={handleChange}
          onKeyDown={handleCommentKeyDown}
          inputRef={commentInputRef}
          inputProps={{
            'aria-autocomplete': 'list',
            'aria-controls': mentionMatch
              ? 'comment-mention-options'
              : undefined,
            'aria-expanded': Boolean(mentionMatch),
            'aria-activedescendant':
              mentionMatch && matchingUsers[highlightedUserIndex]
                ? `comment-mention-option-${highlightedUserIndex}`
                : undefined,
          }}
          error={!!textError}
          helperText={textError}
          disabled={isSubmitting}
          placeholder="Share your thoughts or type @ to mention a user..."
        />
        <Popper
          open={Boolean(mentionMatch)}
          anchorEl={commentInputRef.current}
          placement="bottom-start"
          style={{
            zIndex: 1300,
            width: commentInputRef.current?.clientWidth,
          }}
        >
          <Paper elevation={8}>
            <List
              id="comment-mention-options"
              className={classes.mentionList}
              role="listbox"
              aria-label="User mentions"
            >
              {isLoadingUsers && (
                <ListItem>
                  <ListItemText primary="Loading users..." />
                </ListItem>
              )}
              {userLookupError && (
                <ListItem>
                  <ListItemText
                    primary="Unable to load users"
                    secondary={userLookupError.message}
                  />
                </ListItem>
              )}
              {!isLoadingUsers &&
                !userLookupError &&
                matchingUsers.map((user, index) => (
                  <ListItem
                    key={`${user.namespace}/${user.name}`}
                    id={`comment-mention-option-${index}`}
                    button
                    role="option"
                    aria-selected={highlightedUserIndex === index}
                    onMouseDown={event => event.preventDefault()}
                    onClick={() => insertMention(user)}
                  >
                    <ListItemAvatar>
                      <Avatar src={user.picture}>
                        {getInitials(user.displayName)}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={user.name}
                      secondary={user.displayName}
                    />
                  </ListItem>
                ))}
              {!isLoadingUsers &&
                !userLookupError &&
                catalogUsers &&
                matchingUsers.length === 0 && (
                  <ListItem>
                    <ListItemText primary="No matching users" />
                  </ListItem>
                )}
            </List>
          </Paper>
        </Popper>
        <span className={classes.characterCounter}>
          {commentText.length}/{maxCommentLength}
        </span>

        <Box className={classes.commentActions}>
          <Button
            color="primary"
            variant="contained"
            disabled={isSubmitting || !commentText.trim()}
            type="submit"
            endIcon={
              isSubmitting ? <CircularProgress size={16} /> : <SendIcon />
            }
          >
            {isSubmitting ? 'Posting...' : 'Post Comment'}
          </Button>
        </Box>
      </Box>

      {renderCommentContent()}

      <Dialog
        open={Boolean(deleteDialogCommentId)}
        onClose={() => !isDeleting && setDeleteDialogCommentId(null)}
      >
        <DialogTitle>Delete comment?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This permanently removes the comment. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setDeleteDialogCommentId(null)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            color="secondary"
            variant="contained"
            disabled={isDeleting || !deleteDialogCommentId}
            onClick={() => {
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
        </DialogActions>
      </Dialog>
    </div>
  );
};
