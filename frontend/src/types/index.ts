export type TicketStatus = 'new' | 'open' | 'pending' | 'solved' | 'closed';
export type TicketPriority = 'P0' | 'P1' | 'P2' | 'P3';
export type UserRole = 'customer' | 'agent' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  status: 'online' | 'offline' | 'away';
  createdAt?: string;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  customerId: number;
  customerName?: string;
  agentId?: number;
  agentName?: string;
  category: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string;
  closedAt?: string;
  firstResponseAt?: string;
  slaResponseDue: string;
  attachmentIds: string[];
}

export interface Comment {
  id: number;
  ticketId: number;
  authorId: number;
  authorName: string;
  body: string;
  isInternal: boolean;
  attachmentIds: string[];
  createdAt: string;
}

export interface Template {
  id: number;
  title: string;
  body: string;
  category: string;
  createdAt?: string;
}

export interface TicketStats {
  todayNew: number;
  pending: number;
  solved: number;
  slaAchievementRate: number;
}

export interface DailyTicket {
  date: string;
  count: number;
  solved: number;
}

export interface AgentRank {
  id: number;
  name: string;
  solvedCount: number;
  avgResponseTime: number;
  slaRate: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TicketListResponse {
  tickets: Ticket[];
  total: number;
  page: number;
  pageSize: number;
}
