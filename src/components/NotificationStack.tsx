import { AnimatePresence, motion } from 'motion/react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  Flame,
  PackageCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import type { AppNotification } from '../types/foodtime';

interface NotificationStackProps {
  notifications: AppNotification[];
  onDismiss: (id: string) => void;
  onSelectOrder?: (code: string) => void;
}

function getNotificationIcon(status?: AppNotification['status']) {
  switch (status) {
    case 'received':
      return <BellRing className="h-4 w-4 text-orange-600" />;
    case 'accepted':
      return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
    case 'preparing':
      return <Flame className="h-4 w-4 text-orange-600" />;
    case 'ready':
      return <Sparkles className="h-4 w-4 text-emerald-600" />;
    case 'delivered':
      return <PackageCheck className="h-4 w-4 text-emerald-700" />;
    case 'time_update':
      return <Clock className="h-4 w-4 text-amber-600" />;
    case 'rejected':
      return <XCircle className="h-4 w-4 text-rose-600" />;
    default:
      return <BellRing className="h-4 w-4 text-orange-600" />;
  }
}

export function NotificationStack({
  notifications,
  onDismiss,
  onSelectOrder,
}: NotificationStackProps) {
  return (
    <div
      className="pointer-events-none fixed top-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
    >
      <AnimatePresence>
        {notifications.map((notif) => (
          <motion.div
            key={notif.id}
            layout
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 40, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            className="pointer-events-auto relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-3.5 shadow-xl backdrop-blur-md"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-100">
                {getNotificationIcon(notif.status)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-bold text-zinc-900">
                    {notif.title}
                  </p>
                  {notif.orderCode && (
                    <button
                      type="button"
                      onClick={() => onSelectOrder?.(notif.orderCode)}
                      className="font-mono text-[11px] font-semibold text-orange-600 hover:underline whitespace-nowrap shrink-0"
                    >
                      {notif.orderCode}
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-snug text-zinc-600">
                  {notif.message}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDismiss(notif.id)}
                aria-label="Cerrar notificación"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
