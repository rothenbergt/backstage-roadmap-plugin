import { useApi } from '@backstage/frontend-plugin-api';
import { roadmapApiRef } from '../api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Comment } from '@rothenbergt/backstage-plugin-roadmap-common';

/**
 * Hook for fetching comments for a feature
 */
export const useComments = (featureId: string) => {
  const api = useApi(roadmapApiRef);

  return useQuery({
    queryKey: ['roadmap', 'comments', featureId],
    queryFn: () => api.getCommentsByFeatureId(featureId),
    enabled: Boolean(featureId),
    // Comments don't change that often, so we can cache them for a while
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook for adding a comment to a feature
 */
export const useAddComment = (featureId: string) => {
  const api = useApi(roadmapApiRef);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (text: string) => api.addComment({ featureId, text }),
    onSuccess: newComment => {
      // Prepend because the backend returns comments newest-first
      queryClient.setQueryData<Comment[]>(
        ['roadmap', 'comments', featureId],
        oldComments => [newComment, ...(oldComments || [])],
      );
    },
  });
};

export const useDeleteComment = (featureId: string) => {
  const api = useApi(roadmapApiRef);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) => api.deleteComment(commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['roadmap', 'comments', featureId],
      });
    },
  });
};
