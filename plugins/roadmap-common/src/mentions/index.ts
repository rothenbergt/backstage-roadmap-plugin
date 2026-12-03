// A mention is `@` plus a full user entity ref, e.g. `@user:default/jane.doe`.
// It must start the text or follow whitespace or an opening bracket, so email
// addresses are left alone. The name has to end on a letter or digit, which
// keeps trailing punctuation out of the ref.
const MENTION_SOURCE =
  '(^|[\\s([{])@(user:[a-z0-9][a-z0-9._-]*\\/[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?)';

// Fenced code blocks and inline code. Mentions inside them are not mentions.
const CODE = /(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`)/;

const mentionRegExp = () => new RegExp(MENTION_SOURCE, 'gi');

const lowercase = (entityRef: string) => entityRef.toLocaleLowerCase('en-US');

/**
 * Text to store for a mention of the given user entity ref.
 *
 * @public
 */
export function formatUserMention(entityRef: string): string {
  return `@${lowercase(entityRef)}`;
}

/**
 * User entity refs mentioned in the text, lowercased and without duplicates,
 * in the order they first appear. Mentions inside code are skipped.
 *
 * @public
 */
export function findUserMentions(text: string): string[] {
  const refs = new Set<string>();
  replaceUserMentions(text, ref => {
    refs.add(ref);
    return '';
  });
  return [...refs];
}

/**
 * Replaces every mention in the text, leaving code untouched. The callback
 * gets the lowercased user entity ref and returns the replacement for the
 * whole `@user:...` token.
 *
 * @public
 */
export function replaceUserMentions(
  text: string,
  replacer: (entityRef: string) => string,
): string {
  return text
    .split(CODE)
    .map((part, index) =>
      // Odd parts are the code the split matched.
      index % 2 === 1
        ? part
        : part.replace(
            mentionRegExp(),
            (_match, prefix: string, ref: string) =>
              `${prefix}${replacer(lowercase(ref))}`,
          ),
    )
    .join('');
}

/**
 * The text with each mention shortened to `@name`, for places that show plain
 * text rather than links.
 *
 * @public
 */
export function humanizeUserMentions(text: string): string {
  return replaceUserMentions(text, ref => `@${ref.split('/').pop()}`);
}
