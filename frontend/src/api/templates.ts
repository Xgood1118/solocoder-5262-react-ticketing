import { useQuery } from '@tanstack/react-query';
import type { Template } from '../types';
import { apiClient } from './client';
import { snakeToCamel, convertTimestamps } from '../utils/transform';

interface TemplatesResponse {
  templates: Record<string, unknown>[];
}

export const templatesApi = {
  async getTemplates(category?: string): Promise<Template[]> {
    const params = new URLSearchParams();
    if (category) {
      params.append('category', category);
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<TemplatesResponse>(
      `/templates${queryString}`
    );
    return response.templates.map((t) => snakeToCamel<Template>(convertTimestamps(t)));
  },

  async getTemplate(id: number): Promise<Template> {
    const response = await apiClient.get<Record<string, unknown>>(`/templates/${id}`);
    return snakeToCamel<Template>(convertTimestamps(response));
  },
};

export const useTemplates = (category?: string) => {
  return useQuery({
    queryKey: ['templates', category],
    queryFn: () => templatesApi.getTemplates(category),
  });
};

export const useTemplate = (id: number | undefined) => {
  return useQuery({
    queryKey: ['template', id],
    queryFn: () => (id ? templatesApi.getTemplate(id) : undefined),
    enabled: !!id,
  });
};
