import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MarkdownContent } from '@backstage/core-components';
import { useApiHolder } from '@backstage/frontend-plugin-api';
import {
  entityPresentationApiRef,
  useEntityRefLink,
} from '@backstage/plugin-catalog-react';
import {
  findUserMentions,
  replaceUserMentions,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import styles from './MentionMarkdown.module.css';

const nameFromRef = (entityRef: string) =>
  entityRef.split('/').pop() ?? entityRef;

// Keeps a display name from being read as Markdown inside the link label.
const escapeLabel = (label: string) =>
  label.replace(/[\r\n]+/g, ' ').replace(/([\\[\]*_`<>])/g, '\\$1');

/** Display names for the given user refs, filled in as the catalog answers. */
const useDisplayNames = (entityRefs: string[]) => {
  const presentationApi = useApiHolder().get(entityPresentationApiRef);
  const { data } = useQuery({
    queryKey: ['roadmap', 'mention-names', ...entityRefs],
    enabled: Boolean(presentationApi) && entityRefs.length > 0,
    queryFn: async () => {
      const found = await Promise.all(
        entityRefs.map(entityRef =>
          presentationApi!
            .forEntity(entityRef)
            .promise.then(({ primaryTitle }) => [entityRef, primaryTitle])
            // The plain name from the ref stays in place.
            .catch(() => undefined),
        ),
      );
      return Object.fromEntries(
        found.filter((entry): entry is string[] => !!entry),
      ) as Record<string, string>;
    },
  });
  return data ?? {};
};

/**
 * Renders Markdown and turns every `@user:namespace/name` mention into a link
 * to that user's catalog page, labelled with their current display name.
 */
export const MentionMarkdown = ({ content }: { content: string }) => {
  const entityLink = useEntityRefLink();
  const names = useDisplayNames(findUserMentions(content));

  const markdown = useMemo(
    () =>
      replaceUserMentions(
        content,
        entityRef =>
          `[@${escapeLabel(
            names[entityRef] ?? nameFromRef(entityRef),
          )}](${entityLink(entityRef)})`,
      ),
    [content, names, entityLink],
  );

  return <MarkdownContent content={markdown} className={styles.markdown} />;
};
