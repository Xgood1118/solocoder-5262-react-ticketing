import type { TicketPriority } from '../types';

const SLA_HOURS: Record<TicketPriority, number> = {
  P0: 2,
  P1: 8,
  P2: 24,
  P3: 72,
};

export const getSlaHours = (priority: TicketPriority): number => {
  return SLA_HOURS[priority];
};

export const calculateSlaDue = (priority: TicketPriority, createdAt: string): string => {
  const hours = getSlaHours(priority);
  const created = new Date(createdAt);
  const due = new Date(created.getTime() + hours * 60 * 60 * 1000);
  return due.toISOString();
};

export const getSlaRemainingMs = (slaDue: string): number => {
  return new Date(slaDue).getTime() - Date.now();
};

export const getSlaStatus = (
  slaDue: string,
  priority: TicketPriority
): 'normal' | 'warning' | 'danger' | 'expired' => {
  const remaining = getSlaRemainingMs(slaDue);
  const totalMs = getSlaHours(priority) * 60 * 60 * 1000;

  if (remaining <= 0) return 'expired';

  const ratio = remaining / totalMs;
  if (remaining < 60 * 60 * 1000) return 'danger';
  if (ratio < 0.25) return 'warning';
  return 'normal';
};

export const formatSlaRemaining = (slaDue: string): string => {
  const remaining = getSlaRemainingMs(slaDue);
  const isExpired = remaining <= 0;
  const absRemaining = Math.abs(remaining);

  const seconds = Math.floor(absRemaining / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let result = '';
  if (days > 0) {
    result += `${days}天`;
  }
  if (hours % 24 > 0 || days > 0) {
    result += `${hours % 24}小时`;
  }
  if (days === 0) {
    result += `${minutes % 60}分`;
  }

  return isExpired ? `已超时 ${result}` : `剩余 ${result}`;
};
