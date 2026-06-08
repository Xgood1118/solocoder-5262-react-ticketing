import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Comment } from '../types';
import { apiClient } from './client';
import { snakeToCamel, camelToSnake, convertTimestamps } from '../utils/transform';

interface CommentsResponse {
  comments: Record<string, unknown>[];
}

export const commentsApi = {
  async getComments(ticketId: number): Promise<Comment[]> {
    const response = await apiClient.get<CommentsResponse>(
      `/tickets/${ticketId}/comments`
    );
    return response.comments.map((c) => snakeToCamel<Comment>(convertTimestamps(c)));
  },

  async addComment(
    ticketId: number,
    body: string,
    attachmentIds?: string[]
  ): Promise<Comment> {
    const requestBody = camelToSnake({ body, attachmentIds });
    const response = await apiClient.post<Record<string, unknown>>(
      `/tickets/${ticketId}/comments`,
      requestBody
    );
    return snakeToCamel<Comment>(convertTimestamps(response));
  },

  async addInternalComment(
    ticketId: number,
    body: string,
    attachmentIds?: string[]
  ): Promise<Comment> {
    const requestBody = camelToSnake({ body, attachmentIds });
    const response = await apiClient.post<Record<string, unknown>>(
      `/tickets/${ticketId}/comments/internal`,
      requestBody
    );
    return snakeToCamel<Comment>(convertTimestamps(response));
  },
};

export const useComments = (ticketId: number | undefined) => {
  return useQuery({
    queryKey: ['comments', ticketId],
    queryFn: () => (ticketId ? commentsApi.getComments(ticketId) : []),
    enabled: !!ticketId,
  });
};

export const useCreateComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ticketId,
      body,
      attachmentIds,
      isInternal = false,
    }: {
      ticketId: number;
      body: string;
      attachmentIds?: string[];
      isInternal?: boolean;
    }) =>
      isInternal
        ? commentsApi.addInternalComment(ticketId, body, attachmentIds)
        : commentsApi.addComment(ticketId, body, attachmentIds),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['comments', variables.ticketId] });
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.ticketId] });
    },
  });
};
