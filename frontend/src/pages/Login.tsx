import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { usersApi } from '../api/users';
import { getUsersByRole } from '../api/mockUsers';
import type { UserRole, User } from '../types';
import { UserAvatar } from '../components/UserAvatar';
import { Ticket, Users, Shield } from 'lucide-react';

export const Login = () => {
  const [role, setRole] = useState<UserRole>('customer');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const { login, loginWithUser } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const loadUsers = async () => {
      setUsersLoading(true);
      try {
        const data = await usersApi.getPublicUsers(role);
        setUsers(data);
      } catch (error) {
        console.warn('Failed to load public users, using mock:', error);
        setUsers(getUsersByRole(role));
      } finally {
        setUsersLoading(false);
      }
    };
    loadUsers();
  }, [role]);

  const handleLogin = async () => {
    if (!selectedUser) return;

    setLoading(true);
    try {
      await login(selectedUser.id);
      navigate('/tickets');
    } catch (error) {
      console.warn('Real API login failed, falling back to mock:', error);
      loginWithUser(selectedUser);
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const roles: { value: UserRole; label: string; icon: typeof Users; desc: string }[] = [
    { value: 'customer', label: '客户', icon: Users, desc: '提交工单，查询进度' },
    { value: 'agent', label: '客服', icon: Ticket, desc: '处理工单，回复客户' },
    { value: 'admin', label: '管理员', icon: Shield, desc: '系统管理，数据统计' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg mb-4">
            <Ticket className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">工单系统</h1>
          <p className="text-gray-500">高效、专业的客户服务平台</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              选择角色
            </label>
            <div className="grid grid-cols-3 gap-2">
              {roles.map((r) => (
                <button
                  key={r.value}
                  onClick={() => {
                    setRole(r.value);
                    setSelectedUser(null);
                  }}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 transition-all ${
                    role === r.value
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-200 hover:border-gray-300 text-gray-600'
                  }`}
                >
                  <r.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              选择用户
            </label>
            {usersLoading ? (
              <div className="text-center py-8 text-gray-400">加载中...</div>
            ) : (
            <div className="space-y-2">
              {users.map((user) => (
                <button
                  key={user.id}
                  onClick={() => setSelectedUser(user)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                    selectedUser?.id === user.id
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <UserAvatar user={user} size="md" />
                  <div className="flex-1 text-left">
                    <div className="font-medium text-gray-900">{user.name}</div>
                    <div className="text-xs text-gray-500">{user.email}</div>
                  </div>
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${
                      user.status === 'online'
                        ? 'bg-green-500'
                        : user.status === 'away'
                        ? 'bg-yellow-500'
                        : 'bg-gray-400'
                    }`}
                  />
                </button>
              ))}
            </div>
            )}
          </div>

          <button
            onClick={handleLogin}
            disabled={!selectedUser || loading}
            className="w-full py-3 px-4 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-blue-500/30"
          >
            {loading ? '登录中...' : '登录'}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Mock 数据演示 · 选择任意用户即可登录
        </p>
      </div>
    </div>
  );
};
