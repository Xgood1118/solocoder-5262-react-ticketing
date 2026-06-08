import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Ticket, TicketStatus, TicketPriority } from '../types';
import { apiClient } from './client';
import { snakeToCamel, camelToSnake, convertTimestamps } from '../utils/transform';

interface GetTicketsParams {
  page?: number;
  pageSize?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  query?: string;
  sortBy?: 'created_at' | 'priority' | 'sla';
  sortOrder?: 'asc' | 'desc';
  assigneeId?: number;
  customerId?: number;
}

interface TicketListResponseSnake {
  tickets: Record<string, unknown>[];
  total: number;
  page: number;
  page_size: number;
}

interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}

export const ticketsApi = {
  async getTickets(params: GetTicketsParams = {}): Promise<TicketListResponse> {
    const {
      page = 1,
      pageSize = 10,
      status,
      priority,
      query,
      sortBy,
      sortOrder,
      assigneeId,
      customerId,
    } = params;

    const searchParams = new URLSearchParams();
    searchParams.append('page', String(page));
    searchParams.append('page_size', String(pageSize));
    if (status) searchParams.append('status', status);
    if (priority) searchParams.append('priority', priority);
    if (query) searchParams.append('query', query);
    if (sortBy) searchParams.append('sort_by', sortBy);
    if (sortOrder) searchParams.append('sort_order', sortOrder);
    if (assigneeId) searchParams.append('assignee_id', String(assigneeId));
    if (customerId) searchParams.append('customer_id', String(customerId));

    const response = await apiClient.get<TicketListResponseSnake>(`/tickets?${searchParams.toString()}`);
    
    const tickets = response.tickets.map((t) => 
      snakeToCamel<Ticket>(convertTimestamps(t))
    );

    return {
      tickets,
      total: response.total,
      page: response.page,
      pageSize: response.page_size,
    };
  },

  async getTicket(id: number): Promise<Ticket> {
    const response = await apiClient.get<Record<string, unknown>>(`/tickets/${id}`);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },

  async createTicket(data: {
    title: string;
    description: string;
    priority: TicketPriority;
    category: string;
    tags?: string[];
    attachmentIds?: string[];
  }): Promise<Ticket> {
    const body = camelToSnake(data);
    const response = await apiClient.post<Record<string, unknown>>('/tickets', body);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },

  async updateTicket(id: number, data: Partial<Ticket>): Promise<Ticket> {
    const body = camelToSnake(data);
    const response = await apiClient.put<Record<string, unknown>>(`/tickets/${id}`, body);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },

  async updateTicketStatus(id: number, status: TicketStatus): Promise<Ticket> {
    const body = camelToSnake({ status });
    const response = await apiClient.put<Record<string, unknown>>(`/tickets/${id}`, body);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },

  async assignTicket(id: number): Promise<Ticket> {
    const response = await apiClient.post<Record<string, unknown>>(`/tickets/${id}/assign`);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },

  async transferTicket(id: number, agentId: number): Promise<Ticket> {
    const body = camelToSnake({ agentId });
    const response = await apiClient.post<Record<string, unknown>>(`/tickets/${id}/transfer`, body);
    return snakeToCamel<Ticket>(convertTimestamps(response));
  },
};

export const useTickets = (params: {
  page?: number;
  pageSize?: number;
  status?: TicketStatus;
  priority?: TicketPriority;
  search?: string;
  sortBy?: 'createdAt' | 'priority' | 'sla';
  sortOrder?: 'asc' | 'desc';
  assigneeId?: number;
  customerId?: number;
}) => {
  const apiParams: GetTicketsParams = {
    page: params.page,
    pageSize: params.pageSize,
    status: params.status,
    priority: params.priority,
    query: params.search,
    sortBy: params.sortBy ? (params.sortBy === 'createdAt' ? 'created_at' : params.sortBy) : undefined,
    sortOrder: params.sortOrder,
    assigneeId: params.assigneeId,
    customerId: params.customerId,
  };

  return useQuery({
    queryKey: ['tickets', params],
    queryFn: () => ticketsApi.getTickets(apiParams),
  });
};

export const useTicket = (id: number | undefined) => {
  return useQuery({
    queryKey: ['ticket', id],
    queryFn: () => (id ? ticketsApi.getTicket(id) : undefined),
    enabled: !!id,
  });
};

export const useCreateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ticket: {
      title: string;
      description: string;
      priority: TicketPriority;
      category: string;
      tags?: string[];
      attachmentIds?: string[];
    }) => ticketsApi.createTicket(ticket),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};

export const useUpdateTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Ticket> }) =>
      ticketsApi.updateTicket(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};

export const useUpdateTicketStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: TicketStatus }) =>
      ticketsApi.updateTicketStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};

export const useAssignTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => ticketsApi.assignTicket(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};

export const useTransferTicket = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, agentId }: { id: number; agentId: number }) =>
      ticketsApi.transferTicket(id, agentId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['ticket', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });
};
