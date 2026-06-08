import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTickets } from '../api/tickets';
import { TicketCard } from '../components/TicketCard';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { useAuthStore } from '../store/authStore';
import type { TicketStatus, TicketPriority } from '../types';
import { Search, Filter, ChevronDown, ChevronLeft, ChevronRight, ListFilter, SortAsc } from 'lucide-react';

export const TicketList = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuthStore();
  const isAgentOrAdmin = user?.role === 'agent' || user?.role === 'admin';

  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TicketStatus | ''>(
    (searchParams.get('status') as TicketStatus) || ''
  );
  const [priority, setPriority] = useState<TicketPriority | ''>('');
  const [sortBy, setSortBy] = useState<'createdAt' | 'priority' | 'sla'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showFilters, setShowFilters] = useState(false);

  const assigneeId = useMemo(() => {
    if (searchParams.get('assignee') === 'me' && user) {
      return user.id;
    }
    return undefined;
  }, [searchParams, user]);

  const customerId = useMemo(() => {
    if (searchParams.get('created') === 'me' && user) {
      return user.id;
    }
    return undefined;
  }, [searchParams, user]);

  const { data, isLoading } = useTickets({
    page,
    pageSize,
    status: status || undefined,
    priority: priority || undefined,
    search: search || undefined,
    sortBy,
    sortOrder,
    assigneeId,
    customerId,
  });

  const totalPages = data ? Math.ceil(data.total / pageSize) : 0;

  const statuses: TicketStatus[] = ['new', 'open', 'pending', 'solved', 'closed'];
  const priorities: TicketPriority[] = ['P0', 'P1', 'P2', 'P3'];

  const quickFilters = isAgentOrAdmin
    ? [
        { label: '全部', params: {} },
        { label: '分配给我', params: { assignee: 'me' } },
        { label: '我创建的', params: { created: 'me' } },
      ]
    : [
        { label: '全部', params: {} },
        { label: '我创建的', params: { created: 'me' } },
      ];

  const getPageTitle = () => {
    if (assigneeId) return '分配给我的工单';
    if (customerId) return '我创建的工单';
    return '全部工单';
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{getPageTitle()}</h1>
        <p className="text-gray-500">共 {data?.total || 0} 条工单</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 mb-6">
        <div className="p-4 border-b border-gray-100">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索工单标题或ID..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  showFilters || status || priority
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Filter className="w-4 h-4" />
                筛选
                {(status || priority) && (
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                )}
              </button>

              <div className="relative">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="appearance-none pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="createdAt">创建时间</option>
                  <option value="priority">优先级</option>
                  <option value="sla">SLA剩余</option>
                </select>
                <SortAsc className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>

              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-2 rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                title={sortOrder === 'asc' ? '升序' : '降序'}
              >
                {sortOrder === 'asc' ? (
                  <ChevronDown className="w-4 h-4 text-gray-600" />
                ) : (
                  <ChevronLeft className="w-4 h-4 text-gray-600 rotate-90" />
                )}
              </button>
            </div>
          </div>

          {showFilters && (
            <div className="pt-4 mt-4 border-t border-gray-100">
              <div className="flex flex-wrap gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    状态
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => {
                        setStatus('');
                        setPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        !status
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      全部
                    </button>
                    {statuses.map((s) => (
                      <button
                        key={s}
                        onClick={() => {
                          setStatus(s);
                          setPage(1);
                        }}
                      >
                        <StatusBadge status={s} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1.5">
                    优先级
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() => {
                        setPriority('');
                        setPage(1);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        !priority
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      全部
                    </button>
                    {priorities.map((p) => (
                      <button
                        key={p}
                        onClick={() => {
                          setPriority(p);
                          setPage(1);
                        }}
                      >
                        <PriorityBadge priority={p} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="divide-y divide-gray-100">
          {isLoading ? (
            <div className="p-12 text-center text-gray-400">加载中...</div>
          ) : data?.tickets.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <ListFilter className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>暂无工单</p>
            </div>
          ) : (
            data?.tickets.map((ticket) => (
              <div key={ticket.id} className="p-4">
                <TicketCard ticket={ticket} />
              </div>
            ))
          )}
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-100 flex items-center justify-between">
            <div className="text-sm text-gray-500">
              第 {page} / {totalPages} 页
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                      page === pageNum
                        ? 'bg-blue-600 text-white'
                        : 'hover:bg-gray-100 text-gray-600'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
