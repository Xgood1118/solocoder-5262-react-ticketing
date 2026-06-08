import type { User } from '../types';
import { User as UserIcon } from 'lucide-react';

interface UserAvatarProps {
  user?: Pick<User, 'name' | 'avatar' | 'status'>;
  size?: 'sm' | 'md' | 'lg';
  showStatus?: boolean;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

const statusColors = {
  online: 'bg-green-500',
  offline: 'bg-gray-400',
  away: 'bg-yellow-500',
};

const statusSize = {
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
};

export const UserAvatar = ({ user, size = 'md', showStatus = true }: UserAvatarProps) => {
  const initials = user?.name?.charAt(0) || '?';

  return (
    <div className="relative inline-flex">
      <div
        className={`${sizeClasses[size]} rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-medium shadow-sm`}
      >
        {user?.avatar ? (
          <img
            src={user.avatar}
            alt={user.name}
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {showStatus && user?.status && (
        <span
          className={`absolute bottom-0 right-0 ${statusSize[size]} ${statusColors[user.status]} rounded-full border-2 border-white`}
        />
      )}
    </div>
  );
};
