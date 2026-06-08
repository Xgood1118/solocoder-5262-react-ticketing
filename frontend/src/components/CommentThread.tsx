import type { Comment, UserRole } from '../types';
import { UserAvatar } from './UserAvatar';
import { formatRelativeTime } from '../utils/format';
import { Paperclip, Lock, MessageCircle } from 'lucide-react';

interface CommentThreadProps {
  comments: Comment[];
  userRole?: UserRole;
}

export const CommentThread = ({ comments, userRole }: CommentThreadProps) => {
  const visibleComments = comments.filter(
    (c) => !c.isInternal || userRole === 'agent' || userRole === 'admin'
  );

  if (visibleComments.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-50" />
        <p>暂无评论</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {visibleComments.map((comment) => (
        <div
          key={comment.id}
          className={`flex gap-3 ${comment.isInternal ? 'opacity-80' : ''}`}
        >
          <UserAvatar
            user={{ name: comment.authorName, status: 'online' }}
            size="md"
            showStatus={false}
          />
          <div className="flex-1 min-w-0">
            <div
              className={`rounded-lg p-4 ${
                comment.isInternal
                  ? 'bg-amber-50 border border-amber-200'
                  : 'bg-gray-50 border border-gray-100'
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="font-medium text-gray-900 text-sm">
                  {comment.authorName}
                </span>
                {comment.isInternal && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700">
                    <Lock className="w-3 h-3" />
                    内部备注
                  </span>
                )}
                <span className="text-xs text-gray-400">
                  {formatRelativeTime(comment.createdAt)}
                </span>
              </div>
              <div className="text-sm text-gray-700 whitespace-pre-wrap">
                {comment.body}
              </div>
              {comment.attachmentIds.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <div className="flex items-center gap-2">
                    <Paperclip className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      {comment.attachmentIds.length} 个附件
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};
