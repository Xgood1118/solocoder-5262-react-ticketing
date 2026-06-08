import type { TicketStatus } from '../types';

interface StatusBadgeProps {
  status: TicketStatus;
}

const statusConfig: Record<TicketStatus, { label: string; className: string }> = {
  new: { label: '新建', className: 'bg-blue-100 text-blue-800' },
  open: { label: '处理中', className: 'bg-yellow-100 text-yellow-800' },
  pending: { label: '待客户回复', className: 'bg-purple-100 text-purple-800' },
  solved: { label: '已解决', className: 'bg-green-100 text-green-800' },
  closed: { label: '已关闭', className: 'bg-gray-100 text-gray-800' },
};

export const StatusBadge = ({ status }: StatusBadgeProps) => {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
};
