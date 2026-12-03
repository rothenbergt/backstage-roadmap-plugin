import { useApi } from '@backstage/frontend-plugin-api';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

const MAX_RESULTS = 8;

/**
 * Hook for searching catalog users by name, for mention suggestions.
 * Stays idle while the term is undefined.
 */
export const useUserSearch = (term: string | undefined) => {
  const catalogApi = useApi(catalogApiRef);
  return useQuery({
    queryKey: ['roadmap', 'mention-users', term],
    enabled: term !== undefined,
    queryFn: async () => {
      const { items } = await catalogApi.queryEntities({
        filter: { kind: 'User' },
        fullTextFilter: {
          term: term ?? '',
          fields: [
            'metadata.name',
            'metadata.title',
            'spec.profile.displayname',
          ],
        },
        fields: [
          'kind',
          'metadata.name',
          'metadata.namespace',
          'metadata.title',
          'spec.profile.displayName',
          'spec.profile.picture',
        ],
        orderFields: [{ field: 'metadata.name', order: 'asc' }],
        limit: MAX_RESULTS,
      });
      return items;
    },
    staleTime: 1000 * 60,
    placeholderData: keepPreviousData,
    retry: false,
  });
};
