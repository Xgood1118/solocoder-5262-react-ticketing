import { NavLink, useNavigate } from 'react-router-dom';
import {
  Ticket,
  PlusCircle,
  BarChart3,
  ListTodo,
  Inbox,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export const Sidebar = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const isAgentOrAdmin = user?.role === 'agent' || user?.role === 'admin';

  const navItems = [
    { path: '/tickets', label: '全部工单', icon: ListTodo },
    ...(isAgentOrAdmin
      ? [
          { path: '/tickets?assignee=me', label: '分配给我', icon: Inbox },
          { path: '/tickets?status=open', label: '处理中', icon: Clock },
          { path: '/tickets?status=solved', label: '已解决', icon: CheckCircle2 },
        ]
      : []),
    { path: '/tickets?created=me', label: '我创建的', icon: Ticket },
  ];

  return (
    <aside className="w-60 bg-white border-r border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
            <Ticket className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-gray-800">Ticketing</span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <button
          onClick={() => navigate('/tickets/new')}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors mb-4"
        >
          <PlusCircle className="w-5 h-5" />
          创建工单
        </button>

        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-2">
          工单
        </div>
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`
            }
          >
            <item.icon className="w-4 h-4" />
            {item.label}
          </NavLink>
        ))}

        {isAgentOrAdmin && (
          <>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mt-6 mb-2">
              统计
            </div>
            <NavLink
              to="/stats"
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <BarChart3 className="w-4 h-4" />
              数据报表
            </NavLink>
          </>
        )}
      </nav>

      <div className="p-4 border-t border-gray-100">
        <div className="text-xs text-gray-400">v1.0.0</div>
      </div>
    </aside>
  );
};
