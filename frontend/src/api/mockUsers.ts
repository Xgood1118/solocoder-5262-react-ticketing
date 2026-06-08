import type { User, UserRole } from '../types';

export const mockUsers: User[] = [
  {
    id: 1,
    name: '张三',
    email: 'zhangsan@example.com',
    role: 'customer',
    status: 'online',
  },
  {
    id: 2,
    name: '李四',
    email: 'lisi@example.com',
    role: 'customer',
    status: 'offline',
  },
  {
    id: 3,
    name: '王客服',
    email: 'wangkf@example.com',
    role: 'agent',
    status: 'online',
  },
  {
    id: 4,
    name: '李客服',
    email: 'likf@example.com',
    role: 'agent',
    status: 'away',
  },
  {
    id: 5,
    name: '管理员',
    email: 'admin@example.com',
    role: 'admin',
    status: 'online',
  },
];

export const getUsersByRole = (role: UserRole): User[] => {
  return mockUsers.filter((u) => u.role === role);
};

export const getUserById = (id: number): User | undefined => {
  return mockUsers.find((u) => u.id === id);
};
