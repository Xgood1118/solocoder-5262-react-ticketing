import type { TicketPriority } from '../types';

interface PriorityBadgeProps {
  priority: TicketPriority;
}

const priorityConfig: Record<TicketPriority, { label: string; className: string }> = {
  P0: { label: 'P0 - 紧急', className: 'bg-red-100 text-red-800' },
  P1: { label: 'P1 - 高', className: 'bg-orange-100 text-orange-800' },
  P2: { label: 'P2 - 中', className: 'bg-yellow-100 text-yellow-800' },
  P3: { label: 'P3 - 低', className: 'bg-gray-100 text-gray-800' },
};

export const PriorityBadge = ({ priority }: PriorityBadgeProps) => {
  const config = priorityConfig[priority];
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
};
