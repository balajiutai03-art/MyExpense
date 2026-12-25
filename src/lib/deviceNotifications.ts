export type DeviceNotificationPermission = NotificationPermission | 'unsupported';

let deviceNotificationsEnabled = true;
let deviceNotificationVibration = true;

export function setDeviceNotificationsEnabled(enabled: boolean): void {
  deviceNotificationsEnabled = enabled;
}

export function setDeviceNotificationVibration(enabled: boolean): void {
  deviceNotificationVibration = enabled;
}

export function isDeviceNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getDeviceNotificationPermission(): DeviceNotificationPermission {
  if (!isDeviceNotificationSupported()) return 'unsupported';
  try {
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

export async function requestDeviceNotificationPermission(): Promise<DeviceNotificationPermission> {
  if (!isDeviceNotificationSupported()) return 'unsupported';
  try {
    if (Notification.permission === 'granted') return 'granted';
    if (Notification.permission === 'denied') return 'denied';
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getDeviceNotificationPermission();
  }
}

async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;
    if (navigator.serviceWorker.controller) {
      return await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1200)),
      ]);
    }
    return existing ?? null;
  } catch {
    return null;
  }
}

export async function showDeviceNotification(
  body: string,
  options?: {
    title?: string;
    tag?: string;
    force?: boolean;
  },
): Promise<boolean> {
  if (!isDeviceNotificationSupported()) return false;
  if (!options?.force && !deviceNotificationsEnabled) return false;
  if (getDeviceNotificationPermission() !== 'granted') return false;

  const title = options?.title ?? 'My Expense';
  const tag = options?.tag ?? `my-expense-${Date.now()}`;

  const notificationOptions: NotificationOptions & {
    renotify?: boolean;
    vibrate?: number[];
  } = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    renotify: true,
    data: { url: '/' },
  };

  if (deviceNotificationVibration) {
    notificationOptions.vibrate = [100, 45, 100];
  }

  // Android Chrome / installed PWAs require ServiceWorkerRegistration.showNotification()
  // because `new Notification(...)` throws Illegal constructor on mobile browsers.
  const registration = await getActiveServiceWorkerRegistration();
  if (registration && typeof registration.showNotification === 'function') {
    try {
      await registration.showNotification(title, notificationOptions);
      return true;
    } catch {
      // Fall through to window Notification fallback
    }
  }

  try {
    const n = new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag,
    });
    n.onclick = () => {
      try {
        window.focus();
        n.close();
      } catch {
        // Ignore focus errors
      }
    };
    return true;
  } catch {
    return false;
  }
}

export function pushDeviceNotification(message: string): void {
  if (!deviceNotificationsEnabled) return;
  if (getDeviceNotificationPermission() !== 'granted') return;
  void showDeviceNotification(message);
}
