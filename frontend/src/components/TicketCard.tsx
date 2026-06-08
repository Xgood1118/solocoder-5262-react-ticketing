import type { Ticket } from '../types';
import { StatusBadge } from './StatusBadge';
import { PriorityBadge } from './PriorityBadge';
import { SLATimer } from './SLATimer';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../utils/format';
import { useNavigate } from 'react-router-dom';
import { Paperclip, MessageSquare } from 'lucide-react';

interface TicketCardProps {
  ticket: Ticket;
}

export const TicketCard = ({ ticket }: TicketCardProps) => {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => navigate(`/tickets/${ticket.id}`)}
      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono text-gray-400">#{ticket.id}</span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h3 className="font-medium text-gray-900 truncate mb-1">{ticket.title}</h3>
          <p className="text-sm text-gray-500 line-clamp-2 mb-3">{ticket.description}</p>
          <div className="flex items-center gap-4 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <UserAvatar
                user={{ name: ticket.customerName || '未知用户', status: 'online' }}
                size="sm"
                showStatus={false}
              />
              <span className="ml-1">{ticket.customerName || '未知用户'}</span>
            </span>
            <span>{formatRelativeTime(ticket.createdAt)}</span>
            {(ticket.attachmentIds || []).length > 0 && (
              <span className="flex items-center gap-1">
                <Paperclip className="w-3 h-3" />
                {ticket.attachmentIds?.length}
              </span>
            )}
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3 h-3" />
              评论
            </span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <SLATimer slaDue={ticket.slaResponseDue} priority={ticket.priority} />
          {ticket.agentName && (
            <div className="flex items-center gap-1.5">
              <UserAvatar
                user={{ name: ticket.agentName, status: 'online' }}
                size="sm"
                showStatus={false}
              />
              <span className="text-xs text-gray-500">{ticket.agentName}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
