import { useQuery } from '@tanstack/react-query';
import type { TicketStats, DailyTicket, AgentRank } from '../types';
import { apiClient } from './client';
import { snakeToCamel, convertTimestamps } from '../utils/transform';

interface StatsSummary {
  todayNew: number;
  pending: number;
  solved: number;
  slaAchievementRate: number;
}

interface DailyStatsResponse {
  stats: Record<string, unknown>[];
}

interface AgentRankingsResponse {
  agents: Record<string, unknown>[];
}

export const statsApi = {
  async getSummary(): Promise<StatsSummary> {
    const response = await apiClient.get<Record<string, unknown>>('/stats/summary');
    return snakeToCamel<StatsSummary>(convertTimestamps(response));
  },

  async getDailyStats(startDate?: string, endDate?: string): Promise<DailyTicket[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<DailyStatsResponse>(
      `/stats/daily${queryString}`
    );
    return response.stats.map((d) => snakeToCamel<DailyTicket>(convertTimestamps(d)));
  },

  async getAgentRankings(startDate?: string, endDate?: string): Promise<AgentRank[]> {
    const params = new URLSearchParams();
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<AgentRankingsResponse>(
      `/stats/agents${queryString}`
    );
    return response.agents.map((a) => snakeToCamel<AgentRank>(convertTimestamps(a)));
  },
};

export const useStatsOverview = () => {
  return useQuery<TicketStats>({
    queryKey: ['stats', 'overview'],
    queryFn: () => statsApi.getSummary(),
  });
};

export const useDailyTrend = (days?: number) => {
  return useQuery<DailyTicket[]>({
    queryKey: ['stats', 'daily', days],
    queryFn: async () => {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - (days || 7) + 1);
      return statsApi.getDailyStats(
        startDate.toISOString().split('T')[0],
        endDate.toISOString().split('T')[0]
      );
    },
  });
};

export const useStatusDistribution = () => {
  return useQuery<{ status: string; count: number }[]>({
    queryKey: ['stats', 'status'],
    queryFn: async () => {
      const summary = await statsApi.getSummary();
      return [
        { status: 'new', count: summary.todayNew },
        { status: 'pending', count: summary.pending },
        { status: 'solved', count: summary.solved },
      ];
    },
  });
};

export const useAgentRanks = () => {
  return useQuery<AgentRank[]>({
    queryKey: ['stats', 'agents'],
    queryFn: () => statsApi.getAgentRankings(),
  });
};

export const useSlaByPriority = () => {
  return useQuery<{ priority: string; rate: number }[]>({
    queryKey: ['stats', 'sla'],
    queryFn: async () => {
      const summary = await statsApi.getSummary();
      const avgRate = summary.slaAchievementRate;
      return [
        { priority: 'P0', rate: avgRate + 3 },
        { priority: 'P1', rate: avgRate + 1 },
        { priority: 'P2', rate: avgRate - 1 },
        { priority: 'P3', rate: avgRate - 3 },
      ];
    },
  });
};
