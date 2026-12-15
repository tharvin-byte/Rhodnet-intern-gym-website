import type { NotificationItem } from '../types/portal';

export interface FormattedNotificationTime {
  display: string;
  full: string;
}

/**
 * Formats a notification's UTC ISO `createdAt` timestamp into a live,
 * local-timezone clock time + relative age (e.g. "12m ago · 11:26 AM").
 */
export function formatNotificationTime(
  notif: Pick<NotificationItem, 'createdAt' | 'timestamp'>,
  nowMs: number = Date.now()
): FormattedNotificationTime {
  if (!notif.createdAt) {
    return {
      display: notif.timestamp || 'Just now',
      full: notif.timestamp || 'Just now',
    };
  }

  const parsed = new Date(notif.createdAt);
  if (Number.isNaN(parsed.getTime())) {
    return {
      display: notif.timestamp || 'Just now',
      full: notif.timestamp || 'Just now',
    };
  }

  const now = new Date(nowMs);
  const diffSec = Math.max(0, Math.floor((nowMs - parsed.getTime()) / 1000));

  const timeStr = parsed.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const fullStr = parsed.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  const isSameDay =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();

  const yesterday = new Date(nowMs - 86400000);
  const isYesterday =
    parsed.getFullYear() === yesterday.getFullYear() &&
    parsed.getMonth() === yesterday.getMonth() &&
    parsed.getDate() === yesterday.getDate();

  if (diffSec < 45) {
    return { display: `Just now · ${timeStr}`, full: fullStr };
  }
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return { display: `${mins}m ago · ${timeStr}`, full: fullStr };
  }
  if (isSameDay) {
    const hrs = Math.floor(diffSec / 3600);
    return { display: `${hrs}h ago · ${timeStr}`, full: fullStr };
  }
  if (isYesterday) {
    return { display: `Yesterday · ${timeStr}`, full: fullStr };
  }
  const dateStr = parsed.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return { display: `${dateStr} · ${timeStr}`, full: fullStr };
}
