import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTicket, useUpdateTicketStatus, useTransferTicket } from '../api/tickets';
import { useComments, useCreateComment } from '../api/comments';
import { useAuthStore } from '../store/authStore';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { SLATimer } from '../components/SLATimer';
import { UserAvatar } from '../components/UserAvatar';
import { CommentThread } from '../components/CommentThread';
import { CommentForm } from '../components/CommentForm';
import { getUsersByRole } from '../api/mockUsers';
import type { TicketStatus, Ticket } from '../types';
import { formatDate } from '../utils/format';
import {
  ArrowLeft,
  Play,
  Pause,
  CheckCircle2,
  XCircle,
  RotateCcw,
  UserPlus,
  Paperclip,
  Tag,
  Calendar,
  Clock,
} from 'lucide-react';

const validTransitions: Record<TicketStatus, TicketStatus[]> = {
  new: ['open'],
  open: ['pending', 'solved'],
  pending: ['open', 'solved'],
  solved: ['open', 'closed'],
  closed: [],
};

const actionLabels: Record<string, { label: string; icon: typeof Play; className: string }> = {
  'new-open': { label: '开始处理', icon: Play, className: 'bg-blue-600 hover:bg-blue-700' },
  'open-pending': { label: '待客户回复', icon: Pause, className: 'bg-purple-600 hover:bg-purple-700' },
  'open-solved': { label: '标记解决', icon: CheckCircle2, className: 'bg-green-600 hover:bg-green-700' },
  'pending-open': { label: '重新处理', icon: Play, className: 'bg-blue-600 hover:bg-blue-700' },
  'pending-solved': { label: '标记解决', icon: CheckCircle2, className: 'bg-green-600 hover:bg-green-700' },
  'solved-open': { label: '重开工单', icon: RotateCcw, className: 'bg-yellow-600 hover:bg-yellow-700' },
  'solved-closed': { label: '关闭工单', icon: XCircle, className: 'bg-gray-600 hover:bg-gray-700' },
};

export const TicketDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const ticketId = id ? parseInt(id) : undefined;

  const { data: ticket, isLoading: ticketLoading, error: ticketError } = useTicket(ticketId);
  const { data: comments = [] } = useComments(ticketId);
  const updateStatusMutation = useUpdateTicketStatus();
  const createCommentMutation = useCreateComment();
  const transferMutation = useTransferTicket();

  const [showAssignModal, setShowAssignModal] = useState(false);
  const agents = getUsersByRole('agent');

  const isAgentOrAdmin = user?.role === 'agent' || user?.role === 'admin';

  const getAvailableActions = (status: TicketStatus) => {
    return validTransitions[status] || [];
  };

  const handleStatusChange = (newStatus: TicketStatus) => {
    if (!ticketId) return;
    updateStatusMutation.mutate({ id: ticketId, status: newStatus });
  };

  const handleSubmitComment = (body: string, isInternal: boolean) => {
    if (!ticketId || !user) return;
    createCommentMutation.mutate({
      ticketId,
      authorId: user.id,
      authorName: user.name,
      body,
      isInternal,
      attachmentIds: [],
    });
  };

  const handleAssign = (agentId: number, agentName: string) => {
    if (!ticketId) return;
    transferMutation.mutate({ id: ticketId, agentId });
    setShowAssignModal(false);
  };

  if (ticketLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
          <div className="h-32 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (ticketError) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500">加载失败：{(ticketError as Error).message}</p>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">工单不存在</p>
      </div>
    );
  }

  const availableActions = getAvailableActions(ticket.status);

  return (
    <div className="p-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-sm font-mono text-gray-400">#{ticket.id}</span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                </div>
                <h1 className="text-xl font-bold text-gray-900">{ticket.title}</h1>
              </div>
              <SLATimer slaDue={ticket.slaResponseDue} priority={ticket.priority} />
            </div>

            <div className="prose prose-sm max-w-none text-gray-600 mb-6">
              {ticket.description}
            </div>

            {(ticket.attachmentIds || []).length > 0 && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Paperclip className="w-4 h-4" />
                <span>{ticket.attachmentIds.length} 个附件</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
              {(ticket.tags || []).map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-xs"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {isAgentOrAdmin && availableActions.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="text-sm font-medium text-gray-700 mb-3">操作</div>
              <div className="flex flex-wrap gap-2">
                {availableActions.map((action) => {
                  const key = `${ticket.status}-${action}`;
                  const actionConfig = actionLabels[key];
                  if (!actionConfig) return null;
                  const Icon = actionConfig.icon;
                  return (
                    <button
                      key={action}
                      onClick={() => handleStatusChange(action)}
                      disabled={updateStatusMutation.isPending}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${actionConfig.className}`}
                    >
                      <Icon className="w-4 h-4" />
                      {actionConfig.label}
                    </button>
                  );
                })}
                <button
                  onClick={() => setShowAssignModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                  <UserPlus className="w-4 h-4" />
                  转单
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              评论 ({comments.length})
            </h2>
            <CommentThread comments={comments} userRole={user?.role} />
            <div className="mt-6 pt-6 border-t border-gray-100">
              <CommentForm
                onSubmit={handleSubmitComment}
                isAgent={isAgentOrAdmin}
                submitting={createCommentMutation.isPending}
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">分配信息</h3>
            <div className="space-y-4">
              <div>
                <div className="text-xs text-gray-500 mb-1.5">客服</div>
                {ticket.agentName ? (
                  <div className="flex items-center gap-2">
                    <UserAvatar
                      user={{ name: ticket.agentName, status: 'online' }}
                      size="sm"
                      showStatus={false}
                    />
                    <span className="text-sm font-medium text-gray-900">
                      {ticket.agentName}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-gray-400">暂未分配</span>
                )}
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-1.5">客户</div>
                <div className="flex items-center gap-2">
                  <UserAvatar
                    user={{ name: ticket.customerName || '未知用户', status: 'online' }}
                    size="sm"
                    showStatus={false}
                  />
                  <span className="text-sm font-medium text-gray-900">
                    {ticket.customerName || '未知用户'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">工单信息</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  分类
                </span>
                <span className="text-sm font-medium text-gray-900">{ticket.category}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  创建时间
                </span>
                <span className="text-sm text-gray-700">{formatDate(ticket.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  更新时间
                </span>
                <span className="text-sm text-gray-700">{formatDate(ticket.updatedAt)}</span>
              </div>
              {ticket.resolvedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">解决时间</span>
                  <span className="text-sm text-gray-700">
                    {formatDate(ticket.resolvedAt)}
                  </span>
                </div>
              )}
              {ticket.closedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500">关闭时间</span>
                  <span className="text-sm text-gray-700">
                    {formatDate(ticket.closedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {showAssignModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-96 max-w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">转单给客服</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {agents.map((agent) => (
                <button
                  key={agent.id}
                  onClick={() => handleAssign(agent.id, agent.name)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors text-left"
                >
                  <UserAvatar user={agent} size="sm" />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900 text-sm">{agent.name}</div>
                    <div className="text-xs text-gray-500">{agent.email}</div>
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowAssignModal(false)}
              className="w-full mt-4 py-2 text-gray-600 hover:text-gray-900 text-sm"
            >
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
