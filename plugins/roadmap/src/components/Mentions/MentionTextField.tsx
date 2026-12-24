import {
  KeyboardEvent,
  ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { Avatar, Flex, Popover, Text, TextAreaField } from '@backstage/ui';
import {
  Entity,
  stringifyEntityRef,
  UserEntity,
} from '@backstage/catalog-model';
import { EntityDisplayName } from '@backstage/plugin-catalog-react';
import { formatUserMention } from '@rothenbergt/backstage-plugin-roadmap-common';
import useDebounce from 'react-use/esm/useDebounce';
import { useUserSearch } from '../../hooks';
import styles from './MentionTextField.module.css';

type Mention = { start: number; end: number; query: string };

// An `@` that starts the text or follows whitespace or an opening bracket,
// then the characters typed so far. A finished mention (`@user:default/jane`)
// contains `:` and `/`, so putting the caret back on one does not reopen it.
const MENTION_BEFORE_CARET = /(?:^|[\s([{])@([^\s@:/]*)$/;
// The same goes for a caret at the start of one, where the rest of it
// (`er:default/jane`) comes after the caret.
const REST_OF_FINISHED_MENTION = /^[a-z]*:[^\s@/]+\//i;

const findMention = (text: string, caret: number): Mention | null => {
  const match = MENTION_BEFORE_CARET.exec(text.slice(0, caret));
  if (!match || REST_OF_FINISHED_MENTION.test(text.slice(caret))) {
    return null;
  }
  return { start: caret - match[1].length - 1, end: caret, query: match[1] };
};

type MentionTextFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** The field stops at this length. A mention that would not fit is not inserted. */
  maxLength?: number;
  minRows?: number;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: boolean;
  helperText?: ReactNode;
};

/**
 * A multiline text field that suggests catalog users after an `@` and inserts
 * the pick as `@user:namespace/name`.
 */
export const MentionTextField = ({
  id,
  label,
  value,
  onChange,
  maxLength,
  minRows,
  placeholder,
  disabled,
  required,
  error,
  helperText,
}: MentionTextFieldProps) => {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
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
    // With the caret inside a half-typed name ("@jos|ie"), the rest of that
    // name goes too. Any other word after the caret is the user's own text
    // and stays.
    const tail = value.slice(mention.end);
    const rest = /^[\w.-]*/.exec(tail)?.[0] ?? '';
    const typed = `${mention.query}${rest}`.toLowerCase();
    const profile = (user as UserEntity).spec?.profile;
    const restOfName =
      rest.length > 0 &&
      [user.metadata.name, profile?.displayName, user.metadata.title].some(
        name => name?.toLowerCase().startsWith(typed),
      );
    const after = restOfName ? tail.slice(rest.length) : tail;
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

  const handleKeyDown = (event: KeyboardEvent) => {
    // Keys pressed while composing text with an IME belong to the IME.
    if (!mention || event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'Escape') {
      // Close the suggestions only, not the drawer or dialog around the field.
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Enter' && (!upToDate || isFetching)) {
      // Still searching. Hold Enter back so it does not add a line break
      // and end the mention before the results arrive.
      event.preventDefault();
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

  useEffect(() => {
    inputRef.current = rootRef.current?.querySelector('textarea') ?? null;
  }, []);

  // The field only exposes its wrapper, so the combobox attributes for the
  // suggestion list are set on the textarea itself. It is only a combobox
  // while suggesting, so it reads as a plain text box the rest of the time.
  const activeId =
    mention && active ? `${listId}-${users.indexOf(active)}` : undefined;
  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const attributes = {
      role: mention ? 'combobox' : undefined,
      'aria-autocomplete': mention ? 'list' : undefined,
      'aria-expanded': mention ? 'true' : undefined,
      'aria-controls': mention ? listId : undefined,
      'aria-activedescendant': activeId,
    };
    for (const [name, attribute] of Object.entries(attributes)) {
      if (attribute === undefined) {
        input.removeAttribute(name);
      } else {
        input.setAttribute(name, attribute);
      }
    }
  }, [mention, activeId, listId]);

  // Keep the highlighted user in view when the arrow keys move past the
  // visible part of the list.
  useEffect(() => {
    if (activeId) {
      document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [activeId]);

  const helperId = `${id}-helper-text`;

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
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      onSelect={() => {
        const input = inputRef.current;
        if (input) {
          updateMention(input.value, input.selectionStart);
        }
      }}
    >
      <TextAreaField
        id={id}
        label={label}
        placeholder={placeholder}
        rows={minRows}
        value={value}
        isDisabled={disabled}
        isRequired={required}
        isInvalid={error}
        maxLength={maxLength}
        aria-describedby={helperText ? helperId : undefined}
        onChange={text => {
          onChange(text);
          updateMention(text, inputRef.current?.selectionStart ?? null);
        }}
        onBlur={close}
      />
      {helperText && (
        <Text id={helperId} as="p" variant="body-small" color="danger">
          {helperText}
        </Text>
      )}
      <Popover
        triggerRef={inputRef}
        isOpen={Boolean(mention)}
        onOpenChange={open => !open && close()}
        isNonModal
        hideArrow
        placement="bottom start"
        className={styles.popover}
        // Keep focus, and the caret, in the text field.
        onMouseDown={event => event.preventDefault()}
      >
        <>
          <ul
            id={listId}
            role="listbox"
            aria-label="Users to mention"
            className={users.length ? styles.options : undefined}
            hidden={users.length === 0}
          >
            {users.map((user, index) => {
              const entityRef = stringifyEntityRef(user);
              const profile = (user as UserEntity).spec?.profile;
              return (
                // The text field keeps focus and handles the keys.
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <li
                  key={entityRef}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={user === active}
                  className={styles.option}
                  onClick={() => insert(user)}
                  // Hovering moves the one highlight, so Enter picks what
                  // the pointer is on.
                  onMouseMove={() => setHighlighted(index)}
                >
                  <Avatar
                    size="small"
                    purpose="decoration"
                    src={profile?.picture ?? ''}
                    name={profile?.displayName ?? user.metadata.name}
                  />
                  <Flex direction="column" gap="0.5">
                    <Text variant="body-medium">
                      <EntityDisplayName
                        entityRef={entityRef}
                        hideIcon
                        disableTooltip
                      />
                    </Text>
                    {(profile?.displayName || user.metadata.title) && (
                      <Text variant="body-small" color="secondary">
                        {user.metadata.name}
                      </Text>
                    )}
                  </Flex>
                </li>
              );
            })}
          </ul>
          {status && (
            <Text
              as="p"
              variant="body-small"
              color="secondary"
              role="status"
              className={styles.status}
            >
              {status}
            </Text>
          )}
        </>
      </Popover>
    </div>
  );
};
