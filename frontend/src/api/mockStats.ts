import type { TicketStats, DailyTicket, AgentRank } from '../types';

export const mockStatsApi = {
  getOverview: async (): Promise<TicketStats> => {
    return {
      todayNew: 15,
      pending: 23,
      solved: 42,
      slaAchievementRate: 92.5,
    };
  },

  getDailyTrend: async (days: number = 7): Promise<DailyTicket[]> => {
    const data: DailyTicket[] = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      data.push({
        date: dateStr,
        count: Math.floor(Math.random() * 20) + 10,
        solved: Math.floor(Math.random() * 15) + 8,
      });
    }

    return data;
  },

  getStatusDistribution: async (): Promise<{ status: string; count: number }[]> => {
    return [
      { status: 'new', count: 8 },
      { status: 'open', count: 15 },
      { status: 'pending', count: 12 },
      { status: 'solved', count: 45 },
      { status: 'closed', count: 120 },
    ];
  },

  getAgentRanks: async (): Promise<AgentRank[]> => {
    return [
      { id: 3, name: '王客服', solvedCount: 28, avgResponseTime: 45, slaRate: 95.2 },
      { id: 4, name: '李客服', solvedCount: 22, avgResponseTime: 58, slaRate: 88.6 },
      { id: 6, name: '赵客服', solvedCount: 18, avgResponseTime: 72, slaRate: 85.3 },
      { id: 7, name: '孙客服', solvedCount: 15, avgResponseTime: 65, slaRate: 91.8 },
      { id: 8, name: '周客服', solvedCount: 12, avgResponseTime: 80, slaRate: 82.1 },
    ];
  },

  getSlaByPriority: async (): Promise<{ priority: string; rate: number }[]> => {
    return [
      { priority: 'P0', rate: 98.5 },
      { priority: 'P1', rate: 94.2 },
      { priority: 'P2', rate: 90.8 },
      { priority: 'P3', rate: 85.6 },
    ];
  },
};
