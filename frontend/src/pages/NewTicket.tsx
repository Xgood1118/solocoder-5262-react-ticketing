import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateTicket } from '../api/tickets';
import { useAuthStore } from '../store/authStore';
import type { TicketPriority } from '../types';
import { ArrowLeft, Paperclip, Send } from 'lucide-react';

const categories = ['技术问题', '账号问题', '支付问题', '功能咨询', '投诉建议', '其他'];
const priorities: { value: TicketPriority; label: string; desc: string }[] = [
  { value: 'P0', label: '紧急', desc: '系统不可用、数据丢失等严重问题' },
  { value: 'P1', label: '高', desc: '功能故障、严重影响使用' },
  { value: 'P2', label: '中', desc: '一般问题、部分功能受影响' },
  { value: 'P3', label: '低', desc: '建议咨询、小问题优化' },
];

export const NewTicket = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const createTicketMutation = useCreateTicket();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('P2');
  const [category, setCategory] = useState(categories[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim() || !user) return;

    createTicketMutation.mutate(
      {
        title: title.trim(),
        description: description.trim(),
        priority,
        status: 'new',
        customerId: user.id,
        customerName: user.name,
        category,
        tags: [],
        attachmentIds: [],
      },
      {
        onSuccess: (ticket) => {
          navigate(`/tickets/${ticket.id}`);
        },
      }
    );
  };

  return (
    <div className="p-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
      >
        <ArrowLeft className="w-4 h-4" />
        返回
      </button>

      <div className="max-w-3xl mx-auto">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h1 className="text-xl font-bold text-gray-900 mb-6">创建工单</h1>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                标题 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="简要描述您的问题"
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                分类
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                优先级
              </label>
              <div className="grid grid-cols-4 gap-2">
                {priorities.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => setPriority(p.value)}
                    className={`p-3 rounded-lg border-2 text-left transition-all ${
                      priority === p.value
                        ? p.value === 'P0'
                          ? 'border-red-500 bg-red-50'
                          : p.value === 'P1'
                          ? 'border-orange-500 bg-orange-50'
                          : p.value === 'P2'
                          ? 'border-yellow-500 bg-yellow-50'
                          : 'border-gray-300 bg-gray-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div
                      className={`font-semibold text-sm ${
                        p.value === 'P0'
                          ? 'text-red-700'
                          : p.value === 'P1'
                          ? 'text-orange-700'
                          : p.value === 'P2'
                          ? 'text-yellow-700'
                          : 'text-gray-700'
                      }`}
                    >
                      {p.value}
                    </div>
                    <div className="text-xs font-medium text-gray-600 mt-0.5">
                      {p.label}
                    </div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {priorities.find((p) => p.value === priority)?.desc}
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                问题描述 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="请详细描述您遇到的问题，包括操作步骤、报错信息等"
                rows={8}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                附件
              </label>
              <button
                type="button"
                className="inline-flex items-center gap-2 px-4 py-2 border-2 border-dashed border-gray-200 rounded-lg text-sm text-gray-500 hover:border-gray-300 hover:text-gray-700 transition-colors"
              >
                <Paperclip className="w-4 h-4" />
                上传附件
              </button>
              <p className="text-xs text-gray-400 mt-1.5">
                支持图片、文档等格式，单个文件不超过 10MB
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="px-5 py-2.5 text-gray-600 hover:text-gray-900 font-medium text-sm rounded-lg hover:bg-gray-100 transition-colors"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={!title.trim() || !description.trim() || createTicketMutation.isPending}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg shadow-blue-500/30"
              >
                <Send className="w-4 h-4" />
                提交工单
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
