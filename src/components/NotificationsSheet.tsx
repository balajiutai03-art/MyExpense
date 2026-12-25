import { Bell, BellOff, BellRing, X } from 'lucide-react';
import { formatTimestamp } from '../lib/format';
import type { DeviceNotificationPermission } from '../lib/deviceNotifications';

export interface AppNotification {
  id: string;
  message: string;
  createdAt: string;
}

interface NotificationsSheetProps {
  open: boolean;
  notifications: AppNotification[];
  devicePermission?: DeviceNotificationPermission;
  deviceNotificationsEnabled?: boolean;
  onEnableDeviceNotifications?: () => void;
  onTestDeviceNotification?: () => void;
  onClose: () => void;
  onClearAll: () => void;
}

export function NotificationsSheet({
  open,
  notifications,
  devicePermission = 'unsupported',
  deviceNotificationsEnabled = true,
  onEnableDeviceNotifications,
  onTestDeviceNotification,
  onClose,
  onClearAll,
}: NotificationsSheetProps) {
  if (!open) return null;

  const showEnablePrompt =
    devicePermission === 'default' ||
    (devicePermission === 'granted' && !deviceNotificationsEnabled);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] animate-fade-in cursor-pointer"
        aria-label="Close notifications"
      />

      <div className="relative z-10 w-full sm:max-w-md bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl animate-sheet-up pb-safe max-h-[80vh] flex flex-col">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mt-3 sm:hidden shrink-0" />

        <div className="px-5 pt-4 pb-3.5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Notifications
          </h2>
          <div className="flex items-center gap-1">
            {devicePermission === 'granted' &&
              deviceNotificationsEnabled &&
              onTestDeviceNotification && (
                <button
                  type="button"
                  onClick={onTestDeviceNotification}
                  className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Test
                </button>
              )}
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] -mr-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Phone notification bar permission banner */}
        {showEnablePrompt && onEnableDeviceNotifications && (
          <div className="mx-4 mt-3 px-3.5 py-3 rounded-2xl bg-teal-50/90 dark:bg-teal-500/12 border border-teal-200/70 dark:border-teal-500/25 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-teal-600/12 dark:bg-teal-400/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" strokeWidth={2.2} />
              </div>
              <p className="text-xs font-medium text-teal-950 dark:text-teal-100 leading-snug">
                Show alerts in your phone&apos;s notification bar
              </p>
            </div>
            <button
              type="button"
              onClick={onEnableDeviceNotifications}
              className="min-h-[34px] px-3 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 text-white text-xs font-semibold shrink-0 cursor-pointer transition-colors"
            >
              Enable
            </button>
          </div>
        )}

        {devicePermission === 'denied' && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-2xl bg-amber-50 dark:bg-amber-500/12 border border-amber-200/80 dark:border-amber-500/25 flex items-center gap-2.5 shrink-0">
            <BellOff className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
            <p className="text-xs text-amber-900 dark:text-amber-200 leading-snug">
              Phone notifications are blocked. Allow Notifications for this site in your browser settings.
            </p>
          </div>
        )}

        <div className="overflow-y-auto p-4">
          {notifications.length === 0 ? (
            <div className="py-10 text-center">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No notifications yet
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {notifications.map((item) => (
                <div key={item.id} className="py-3 first:pt-1 last:pb-1">
                  <p className="text-sm text-slate-800 dark:text-slate-100 leading-snug">
                    {item.message}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    {formatTimestamp(item.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
