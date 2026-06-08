import { useState, useEffect } from 'react';
import type { TicketPriority } from '../types';
import { formatSlaRemaining, getSlaStatus, getSlaRemainingMs } from '../utils/sla';
import { Clock, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';

interface SLATimerProps {
  slaDue?: string | number | null;
  priority: TicketPriority;
}

export const SLATimer = ({ slaDue, priority }: SLATimerProps) => {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!slaDue) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium bg-gray-100 text-gray-500">
        <Clock className="w-4 h-4" />
        <span>--</span>
      </div>
    );
  }

  const slaDueStr = typeof slaDue === 'number' ? new Date(slaDue * 1000).toISOString() : slaDue;
  const status = getSlaStatus(slaDueStr, priority);
  const remaining = getSlaRemainingMs(slaDueStr);
  const isExpired = remaining <= 0;

  const statusConfig = {
    normal: {
      text: 'text-gray-600',
      bg: 'bg-gray-50',
      icon: Clock,
      animate: false,
    },
    warning: {
      text: 'text-yellow-600',
      bg: 'bg-yellow-50',
      icon: AlertTriangle,
      animate: false,
    },
    danger: {
      text: 'text-red-600',
      bg: 'bg-red-50',
      icon: AlertCircle,
      animate: true,
    },
    expired: {
      text: 'text-red-700',
      bg: 'bg-red-100',
      icon: AlertCircle,
      animate: true,
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-sm font-medium ${config.bg} ${config.text} ${
        config.animate ? 'animate-pulse' : ''
      }`}
    >
      <Icon className="w-4 h-4" />
      <span>{formatSlaRemaining(slaDueStr)}</span>
      {isExpired && <span className="text-xs font-bold">超时</span>}
    </div>
  );
};
