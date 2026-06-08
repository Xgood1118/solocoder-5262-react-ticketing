import type { Ticket, TicketStatus, TicketPriority, PaginatedResponse } from '../types';
import { calculateSlaDue } from '../utils/sla';

const now = new Date();

const generateTickets = (): Ticket[] => {
  const tickets: Ticket[] = [];
  const statuses: TicketStatus[] = ['new', 'open', 'pending', 'solved', 'closed'];
  const priorities: TicketPriority[] = ['P0', 'P1', 'P2', 'P3'];
  const categories = ['技术问题', '账号问题', '支付问题', '功能咨询', '投诉建议'];
  const customers = [
    { id: 1, name: '张三' },
    { id: 2, name: '李四' },
  ];
  const agents = [
    { id: 3, name: '王客服' },
    { id: 4, name: '李客服' },
  ];

  const titles = [
    '登录失败，提示账号密码错误',
    '支付后订单状态未更新',
    '希望增加批量导出功能',
    '页面加载速度太慢',
    '咨询产品价格和套餐',
    '账号被锁定，无法登录',
    '移动端适配有问题',
    '建议增加深色模式',
    'API接口文档不完整',
    '退款申请提交后多久到账',
    '上传图片失败',
    '搜索功能不好用',
    '数据导出格式问题',
    '客服响应太慢',
    '希望增加微信登录',
  ];

  for (let i = 0; i < 25; i++) {
    const status = statuses[i % statuses.length];
    const priority = priorities[i % priorities.length];
    const customer = customers[i % customers.length];
    const agent = agents[i % agents.length];
    const createdAt = new Date(now.getTime() - i * 3600 * 1000 * Math.random() * 24);
    const slaResponseDue = calculateSlaDue(priority, createdAt.toISOString());

    const ticket: Ticket = {
      id: 1000 + i,
      title: titles[i % titles.length],
      description: `这是工单的详细描述内容。用户遇到了一些问题，需要客服协助解决。问题描述如下：${titles[i % titles.length]}。请尽快处理，谢谢！`,
      priority,
      status,
      customerId: customer.id,
      customerName: customer.name,
      agentId: status !== 'new' ? agent.id : undefined,
      agentName: status !== 'new' ? agent.name : undefined,
      category: categories[i % categories.length],
      tags: ['标签1', '标签2'],
      createdAt: createdAt.toISOString(),
      updatedAt: createdAt.toISOString(),
      slaResponseDue,
      attachmentIds: [],
    };

    if (status === 'solved' || status === 'closed') {
      ticket.resolvedAt = new Date(createdAt.getTime() + 3600 * 1000 * 2).toISOString();
    }
    if (status === 'closed') {
      ticket.closedAt = new Date(createdAt.getTime() + 3600 * 1000 * 5).toISOString();
    }

    tickets.push(ticket);
  }

  return tickets;
};

export const mockTickets = generateTickets();

let ticketsData = [...mockTickets];

export const mockTicketsApi = {
  getTickets: async (params: {
    page?: number;
    pageSize?: number;
    status?: TicketStatus;
    priority?: TicketPriority;
    search?: string;
    sortBy?: 'createdAt' | 'priority' | 'sla';
    sortOrder?: 'asc' | 'desc';
    assigneeId?: number;
    customerId?: number;
  }): Promise<PaginatedResponse<Ticket>> => {
    const {
      page = 1,
      pageSize = 10,
      status,
      priority,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      assigneeId,
      customerId,
    } = params;

    let filtered = [...ticketsData];

    if (status) {
      filtered = filtered.filter((t) => t.status === status);
    }
    if (priority) {
      filtered = filtered.filter((t) => t.priority === priority);
    }
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(
        (t) => t.title.toLowerCase().includes(s) || String(t.id).includes(s)
      );
    }
    if (assigneeId) {
      filtered = filtered.filter((t) => t.agentId === assigneeId);
    }
    if (customerId) {
      filtered = filtered.filter((t) => t.customerId === customerId);
    }

    const priorityOrder: Record<TicketPriority, number> = {
      P0: 0,
      P1: 1,
      P2: 2,
      P3: 3,
    };

    filtered.sort((a, b) => {
      let comparison = 0;
      switch (sortBy) {
        case 'createdAt':
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
        case 'priority':
          comparison = priorityOrder[a.priority] - priorityOrder[b.priority];
          break;
        case 'sla':
          comparison = new Date(a.slaResponseDue).getTime() - new Date(b.slaResponseDue).getTime();
          break;
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    const total = filtered.length;
    const start = (page - 1) * pageSize;
    const data = filtered.slice(start, start + pageSize);

    return { data, total, page, pageSize };
  },

  getTicket: async (id: number): Promise<Ticket | undefined> => {
    return ticketsData.find((t) => t.id === id);
  },

  createTicket: async (
    ticket: Omit<Ticket, 'id' | 'createdAt' | 'updatedAt' | 'slaResponseDue'>
  ): Promise<Ticket> => {
    const newId = Math.max(...ticketsData.map((t) => t.id)) + 1;
    const now = new Date().toISOString();
    const newTicket: Ticket = {
      ...ticket,
      id: newId,
      createdAt: now,
      updatedAt: now,
      slaResponseDue: calculateSlaDue(ticket.priority, now),
      attachmentIds: ticket.attachmentIds || [],
    };
    ticketsData.unshift(newTicket);
    return newTicket;
  },

  updateTicket: async (id: number, updates: Partial<Ticket>): Promise<Ticket | undefined> => {
    const index = ticketsData.findIndex((t) => t.id === id);
    if (index === -1) return undefined;
    ticketsData[index] = {
      ...ticketsData[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return ticketsData[index];
  },

  updateTicketStatus: async (id: number, status: TicketStatus): Promise<Ticket | undefined> => {
    const ticket = ticketsData.find((t) => t.id === id);
    if (!ticket) return undefined;

    const now = new Date().toISOString();
    const updates: Partial<Ticket> = {
      status,
      updatedAt: now,
    };

    if (status === 'solved') {
      updates.resolvedAt = now;
    }
    if (status === 'closed') {
      updates.closedAt = now;
    }
    if (status === 'open' && !ticket.firstResponseAt) {
      updates.firstResponseAt = now;
    }

    return mockTicketsApi.updateTicket(id, updates);
  },
};
