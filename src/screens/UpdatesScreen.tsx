import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  Info,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../constants/categories';
import { playSound } from '../lib/sounds';
import { AppLogo } from '../components/AppLogo';
import { usePWAInstall } from '../hooks/usePWAInstall';

const LAST_CHECK_KEY = 'my_expense_last_update_check_v1';

interface UpdatesScreenProps {
  transactionCount: number;
  accountCount: number;
  customCategoryCount: number;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
  onBeforeReload: () => void;
}

type UpdateStatus = 'idle' | 'checking' | 'up_to_date' | 'update_ready' | 'offline';

function loadLastChecked(): string | null {
  try {
    return localStorage.getItem(LAST_CHECK_KEY);
  } catch {
    return null;
  }
}

function saveLastChecked(iso: string): void {
  try {
    localStorage.setItem(LAST_CHECK_KEY, iso);
  } catch {
    // ignore storage errors
  }
}

function formatCheckedTimestamp(iso: string | null): string {
  if (!iso) return 'Not checked yet';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return 'Not checked yet';
  const diffSec = Math.floor((Date.now() - ts) / 1000);
  if (diffSec < 45) return 'Just now';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(ts));
}

export function UpdatesScreen({
  transactionCount,
  accountCount,
  customCategoryCount,
  onNotify,
  onBeforeReload,
}: UpdatesScreenProps) {
  const { isInstalled } = usePWAInstall();
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [lastChecked, setLastChecked] = useState<string | null>(() => loadLastChecked());
  const [swActive, setSwActive] = useState<boolean>(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  const inspectRegistration = useCallback(async () => {
    if (!('serviceWorker' in navigator)) {
      setSwActive(false);
      return null;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      setSwActive(Boolean(reg?.active || navigator.serviceWorker.controller));
      if (reg?.waiting) {
        setWaitingWorker(reg.waiting);
        setStatus('update_ready');
      }
      return reg ?? null;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    void inspectRegistration();
  }, [inspectRegistration]);

  const handleCheckForUpdates = async () => {
    if (status === 'checking') return;
    setStatus('checking');

    const nowISO = new Date().toISOString();

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      await new Promise((r) => window.setTimeout(r, 450));
      setLastChecked(nowISO);
      saveLastChecked(nowISO);
      setStatus('offline');
      onNotify(`Offline mode · Running ${APP_NAME} v${APP_VERSION}`);
      return;
    }

    try {
      const reg = await inspectRegistration();
      if (reg) {
        await reg.update();
        await new Promise((r) => window.setTimeout(r, 550));

        if (reg.waiting) {
          setWaitingWorker(reg.waiting);
          setLastChecked(nowISO);
          saveLastChecked(nowISO);
          setStatus('update_ready');
          playSound('notification');
          onNotify('A new update is ready to install!');
          return;
        }

        if (reg.installing) {
          const worker = reg.installing;
          await new Promise<void>((resolve) => {
            const timeout = window.setTimeout(() => resolve(), 2500);
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed' || worker.state === 'redundant') {
                window.clearTimeout(timeout);
                resolve();
              }
            });
          });

          if (reg.waiting) {
            setWaitingWorker(reg.waiting);
            setLastChecked(nowISO);
            saveLastChecked(nowISO);
            setStatus('update_ready');
            playSound('notification');
            onNotify('A new update is ready to install!');
            return;
          }
        }
      } else {
        await new Promise((r) => window.setTimeout(r, 550));
      }

      setLastChecked(nowISO);
      saveLastChecked(nowISO);
      setStatus('up_to_date');
      playSound('notification');
      onNotify(`${APP_NAME} v${APP_VERSION} is up to date.`);
    } catch {
      setLastChecked(nowISO);
      saveLastChecked(nowISO);
      setStatus('up_to_date');
      playSound('notification');
      onNotify(`${APP_NAME} v${APP_VERSION} is up to date.`);
    }
  };

  const handleApplyUpdate = () => {
    onBeforeReload();
    if (waitingWorker) {
      let reloaded = false;
      const reloadOnce = () => {
        if (reloaded) return;
        reloaded = true;
        window.location.reload();
      };
      navigator.serviceWorker?.addEventListener('controllerchange', reloadOnce, { once: true });
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      window.setTimeout(reloadOnce, 800);
    } else {
      window.location.reload();
    }
  };

  const details = [
    {
      label: 'Current Version',
      value: `v${APP_VERSION}`,
      icon: Info,
    },
    {
      label: 'Release Channel',
      value: 'Stable',
      icon: ShieldCheck,
    },
    {
      label: 'App Mode',
      value: isInstalled ? 'Installed App' : 'Web Browser',
      icon: Smartphone,
    },
    {
      label: 'Offline Cache',
      value: swActive ? 'Active (Offline Ready)' : 'Browser Cache',
      icon: HardDrive,
    },
    {
      label: 'Last Checked',
      value: formatCheckedTimestamp(lastChecked),
      icon: RefreshCw,
    },
  ];

  const highlights = [
    '6 color themes with Light, Dark & System appearance modes',
    'Planning tools: Monthly & Category Budgets and Money Calendar',
    'Custom Categories creator via Other with icons & color swatches',
    'My Accounts with live balances, transfers & Main account toggle',
    'Offline-first PWA support, Home Widget preview & JSON Backup/Restore',
  ];

  return (
    <div className="animate-view-enter max-w-2xl mx-auto space-y-5">
      {/* Version & Update Hero Card */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-6 sm:p-7 surface-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4">
            <AppLogo size="lg" />
            <div>
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                {APP_NAME}
              </h2>
              <p className="text-sm font-semibold text-teal-700 dark:text-teal-400 tabular-nums mt-0.5">
                Version {APP_VERSION}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                {status === 'checking' && (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-teal-600 dark:text-teal-400" />
                    <span>Checking for updates...</span>
                  </>
                )}
                {status === 'update_ready' && (
                  <>
                    <Download className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span className="font-medium text-amber-700 dark:text-amber-400">
                      New update downloaded &amp; ready
                    </span>
                  </>
                )}
                {status === 'offline' && (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                    <span>Offline · Latest cached build active</span>
                  </>
                )}
                {(status === 'idle' || status === 'up_to_date') && (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>You are on the latest version</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            {status === 'update_ready' ? (
              <button
                type="button"
                onClick={handleApplyUpdate}
                className="h-11 px-5 rounded-xl hero-card text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Restart &amp; Update</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCheckForUpdates}
                disabled={status === 'checking'}
                className="h-11 px-5 rounded-xl hero-card text-white text-sm font-semibold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-65 whitespace-nowrap"
              >
                <RefreshCw className={`w-4 h-4 ${status === 'checking' ? 'animate-spin' : ''}`} />
                <span>{status === 'checking' ? 'Checking...' : 'Check for Updates'}</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Build & App Information */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80">
          <h3 className="text-xs font-bold uppercase tracking-[0.07em] text-slate-400 dark:text-slate-500">
            App Version &amp; Build Details
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {details.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.label}
                className="px-5 py-3.5 flex items-center justify-between gap-4"
              >
                <span className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
                  <Icon className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  <span>{row.label}</span>
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums text-right">
                  {row.value}
                </span>
              </div>
            );
          })}
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="flex items-center gap-3 text-sm font-medium text-slate-600 dark:text-slate-300">
              <Sparkles className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              <span>Local Data Stored</span>
            </span>
            <span className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums text-right">
              {transactionCount} {transactionCount === 1 ? 'entry' : 'entries'} · {accountCount}{' '}
              {accountCount === 1 ? 'account' : 'accounts'}
              {customCategoryCount > 0 ? ` · ${customCategoryCount} custom` : ''}
            </span>
          </div>
        </div>
      </section>

      {/* Version Release Summary */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            What&apos;s in v{APP_VERSION}
          </h3>
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
            Current Release
          </span>
        </div>
        <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
          {highlights.map((item) => (
            <li key={item} className="flex items-start gap-2.5 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
