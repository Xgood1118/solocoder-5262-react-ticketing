import type { Comment } from '../types';

const mockCommentsMap: Record<number, Comment[]> = {};

const generateComments = (ticketId: number): Comment[] => {
  if (mockCommentsMap[ticketId]) {
    return mockCommentsMap[ticketId];
  }

  const comments: Comment[] = [
    {
      id: ticketId * 10 + 1,
      ticketId,
      authorId: 1,
      authorName: '张三',
      body: '您好，我遇到了这个问题，已经尝试过重新登录，但还是不行。麻烦帮忙看一下，谢谢！',
      isInternal: false,
      attachmentIds: [],
      createdAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
    },
    {
      id: ticketId * 10 + 2,
      ticketId,
      authorId: 3,
      authorName: '王客服',
      body: '您好，感谢您的反馈。我已经收到您的问题，正在为您排查。请问您是在什么操作后遇到的这个问题呢？',
      isInternal: false,
      attachmentIds: [],
      createdAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
    },
    {
      id: ticketId * 10 + 3,
      ticketId,
      authorId: 3,
      authorName: '王客服',
      body: '这个问题可能和最近的系统更新有关，需要联系技术部门确认一下。',
      isInternal: true,
      attachmentIds: [],
      createdAt: new Date(Date.now() - 3600 * 1000 * 3.5).toISOString(),
    },
    {
      id: ticketId * 10 + 4,
      ticketId,
      authorId: 1,
      authorName: '张三',
      body: '好的，麻烦您尽快处理，这个问题比较紧急。',
      isInternal: false,
      attachmentIds: [],
      createdAt: new Date(Date.now() - 3600 * 1000 * 3).toISOString(),
    },
  ];

  mockCommentsMap[ticketId] = comments;
  return comments;
};

export const mockCommentsApi = {
  getComments: async (ticketId: number): Promise<Comment[]> => {
    return generateComments(ticketId);
  },

  createComment: async (
    comment: Omit<Comment, 'id' | 'createdAt'>
  ): Promise<Comment> => {
    const comments = generateComments(comment.ticketId);
    const newId = Math.max(...comments.map((c) => c.id), 0) + 1;
    const newComment: Comment = {
      ...comment,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    comments.push(newComment);
    return newComment;
  },
};
