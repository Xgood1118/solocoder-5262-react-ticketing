import { useState, useEffect } from 'react';
import type { TicketPriority } from '../types';
import { formatSlaRemaining, getSlaStatus, getSlaRemainingMs } from '../utils/sla';
import { Clock, AlertTriangle, AlertCircle, CheckCircle } from 'lucide-react';

interface SLATimerProps {
  slaDue: string;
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

  const status = getSlaStatus(slaDue, priority);
  const remaining = getSlaRemainingMs(slaDue);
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
      <span>{formatSlaRemaining(slaDue)}</span>
      {isExpired && <span className="text-xs font-bold">超时</span>}
    </div>
  );
};
