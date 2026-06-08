import { useState } from 'react';
import { TemplateSelector } from './TemplateSelector';
import { Paperclip, Send, Lock } from 'lucide-react';

interface CommentFormProps {
  onSubmit: (body: string, isInternal: boolean) => void;
  isAgent?: boolean;
  placeholder?: string;
  submitting?: boolean;
}

export const CommentForm = ({
  onSubmit,
  isAgent = false,
  placeholder = '输入您的回复...',
  submitting = false,
}: CommentFormProps) => {
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    onSubmit(body.trim(), isInternal);
    setBody('');
  };

  const handleTemplateSelect = (templateBody: string) => {
    setBody(templateBody);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center gap-2">
        {isAgent && (
          <TemplateSelector onSelect={handleTemplateSelect} />
        )}
        {isAgent && (
          <button
            type="button"
            onClick={() => setIsInternal(!isInternal)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              isInternal
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <Lock className="w-4 h-4" />
            {isInternal ? '内部备注' : '公开回复'}
          </button>
        )}
      </div>

      <div className="relative">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={placeholder}
          rows={4}
          className="w-full px-4 py-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
        />
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <Paperclip className="w-4 h-4" />
          添加附件
        </button>
        <button
          type="submit"
          disabled={!body.trim() || submitting}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="w-4 h-4" />
          发送
        </button>
      </div>
    </form>
  );
};
