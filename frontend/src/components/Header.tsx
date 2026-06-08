import { useAuthStore } from '../store/authStore';
import { UserAvatar } from './UserAvatar';
import { LogOut, Bell, Settings } from 'lucide-react';

export const Header = () => {
  const { user, logout } = useAuthStore();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <h1 className="text-lg font-semibold text-gray-800">工单系统</h1>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors relative">
          <Bell className="w-5 h-5 text-gray-600" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
        </button>
        <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
          <Settings className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex items-center gap-3 ml-2 pl-3 border-l border-gray-200">
          <UserAvatar user={user || undefined} size="sm" />
          <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-800">{user?.name}</span>
            <span className="text-xs text-gray-500">
              {user?.role === 'agent' ? '客服' : user?.role === 'admin' ? '管理员' : '客户'}
            </span>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            title="退出登录"
          >
            <LogOut className="w-4 h-4 text-gray-600" />
          </button>
        </div>
      </div>
    </header>
  );
};
