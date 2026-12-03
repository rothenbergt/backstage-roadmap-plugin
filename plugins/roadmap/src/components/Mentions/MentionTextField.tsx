import { ReactNode, useId, useRef, useState } from 'react';
import {
  Avatar,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Paper,
  Popper,
  TextField,
  Typography,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import {
  Entity,
  stringifyEntityRef,
  UserEntity,
} from '@backstage/catalog-model';
import { EntityDisplayName } from '@backstage/plugin-catalog-react';
import { formatUserMention } from '@rothenbergt/backstage-plugin-roadmap-common';
import useDebounce from 'react-use/esm/useDebounce';
import { useUserSearch } from '../../hooks';

const useStyles = makeStyles(theme => ({
  popper: {
    // The fields live inside a drawer and a dialog.
    zIndex: theme.zIndex.tooltip,
  },
  options: {
    maxHeight: 280,
    overflowY: 'auto',
    minWidth: 240,
  },
  avatar: {
    width: 32,
    height: 32,
  },
  status: {
    padding: theme.spacing(1.5, 2),
    color: theme.palette.text.secondary,
  },
}));

type Mention = { start: number; end: number; query: string };

// An `@` that starts the text or follows whitespace or an opening bracket,
// then the characters typed so far. A finished mention (`@user:default/jane`)
// contains `:` and `/`, so putting the caret back on one does not reopen it.
const MENTION_BEFORE_CARET = /(?:^|[\s([{])@([^\s@:/]*)$/;

const findMention = (text: string, caret: number): Mention | null => {
  const match = MENTION_BEFORE_CARET.exec(text.slice(0, caret));
  return match
    ? { start: caret - match[1].length - 1, end: caret, query: match[1] }
    : null;
};

type MentionTextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Longer text is rejected, including a mention that would not fit. */
  maxLength?: number;
  minRows?: number;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: ReactNode;
  className?: string;
};

/**
 * A multiline text field that suggests catalog users after an `@` and inserts
 * the pick as `@user:namespace/name`.
 */
export const MentionTextField = ({
  value,
  onChange,
  maxLength,
  ...textFieldProps
}: MentionTextFieldProps) => {
  const classes = useStyles();
  const listId = useId();
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const [mention, setMention] = useState<Mention | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>();
  const [highlighted, setHighlighted] = useState(0);
  const [noRoom, setNoRoom] = useState(false);

  useDebounce(() => setSearchTerm(mention?.query), 200, [mention?.query]);

  const { data, isFetching, isError, isPlaceholderData } = useUserSearch(
    mention ? searchTerm : undefined,
  );
  const users = mention && searchTerm !== undefined && data ? data : [];
  // The list can briefly show an earlier search. Enter waits for this one.
  const upToDate = searchTerm === mention?.query && !isPlaceholderData;
  const active = users[Math.min(highlighted, users.length - 1)];

  const close = () => {
    setMention(null);
    setSearchTerm(undefined);
    setNoRoom(false);
  };

  const updateMention = (text: string, caret: number | null) => {
    const found = findMention(text, caret ?? text.length);
    if (!found) {
      close();
      return;
    }
    setMention(found);
    setHighlighted(0);
    setNoRoom(false);
  };

  const insert = (user: Entity) => {
    if (!mention) {
      return;
    }
    const before = value.slice(0, mention.start);
    // Replace the whole word the caret is in, not only the part before it.
    const after = value.slice(mention.end).replace(/^[\w.-]*/, '');
    const inserted = `${formatUserMention(stringifyEntityRef(user))}${
      /^\s/.test(after) ? '' : ' '
    }`;
    const next = `${before}${inserted}${after}`;
    if (maxLength !== undefined && next.length > maxLength) {
      setNoRoom(true);
      return;
    }
    close();
    onChange(next);
    const caret = before.length + inserted.length;
    requestAnimationFrame(() => {
      inputRef.current?.setSelectionRange(caret, caret);
    });
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    // Keys pressed while composing text with an IME belong to the IME.
    if (!mention || event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape') {
      // Close the suggestions only, not the drawer or dialog around the field.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (users.length === 0) {
      return;
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlighted(index => (index + 1) % users.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlighted(index => (index - 1 + users.length) % users.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (upToDate) {
        insert(active);
      }
    }
  };

  let status: string | undefined;
  if (noRoom) {
    status = 'Not enough room for this mention';
  } else if (isError) {
    status = 'Unable to load users';
  } else if (users.length === 0) {
    status =
      upToDate && !isFetching ? 'No matching users' : 'Searching users...';
  }

  return (
    <>
      <TextField
        {...textFieldProps}
        variant="outlined"
        fullWidth
        multiline
        value={value}
        inputRef={inputRef}
        onChange={event => {
          const text = event.target.value;
          if (maxLength !== undefined && text.length > maxLength) {
            return;
          }
          onChange(text);
          updateMention(text, event.target.selectionStart);
        }}
        onSelect={() => {
          const input = inputRef.current;
          if (input) {
            updateMention(input.value, input.selectionStart);
          }
        }}
        onBlur={close}
        onKeyDown={handleKeyDown}
        inputProps={{
          // Only a combobox while suggesting, so it reads as a text box.
          role: mention ? 'combobox' : undefined,
          'aria-autocomplete': mention ? 'list' : undefined,
          'aria-expanded': mention ? true : undefined,
          'aria-controls': mention ? listId : undefined,
          'aria-activedescendant':
            mention && active
              ? `${listId}-${users.indexOf(active)}`
              : undefined,
        }}
      />
      <Popper
        open={Boolean(mention)}
        anchorEl={inputRef.current}
        placement="bottom-start"
        className={classes.popper}
        style={{ width: inputRef.current?.clientWidth }}
      >
        <Paper
          elevation={8}
          // Keep focus, and the caret, in the text field.
          onMouseDown={event => event.preventDefault()}
        >
          <List
            id={listId}
            role="listbox"
            aria-label="Users to mention"
            className={classes.options}
            disablePadding={users.length === 0}
          >
            {users.map((user, index) => {
              const entityRef = stringifyEntityRef(user);
              const profile = (user as UserEntity).spec?.profile;
              return (
                <ListItem
                  key={entityRef}
                  id={`${listId}-${index}`}
                  button
                  dense
                  role="option"
                  selected={user === active}
                  aria-selected={user === active}
                  onClick={() => insert(user)}
                >
                  <ListItemAvatar>
                    <Avatar src={profile?.picture} className={classes.avatar}>
                      {user.metadata.name.charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <EntityDisplayName
                        entityRef={entityRef}
                        hideIcon
                        disableTooltip
                      />
                    }
                    secondary={
                      profile?.displayName || user.metadata.title
                        ? user.metadata.name
                        : undefined
                    }
                  />
                </ListItem>
              );
            })}
          </List>
          {status && (
            <Typography
              variant="body2"
              role="status"
              className={classes.status}
            >
              {status}
            </Typography>
          )}
        </Paper>
      </Popper>
    </>
  );
};
