import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  CheckCircle2,
  Download,
  Landmark,
  Moon,
  Share,
  Smartphone,
  Sun,
} from 'lucide-react';
import {
  calculateAccountBalances,
  calculateMonthTotal,
  calculateTodayStats,
  formatCurrency,
  formatMonthYear,
  getCurrentMonthKey,
} from '../lib/format';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Account, CurrencyCode, Transaction, TransactionType } from '../types/expense';
import { AppLogo } from '../components/AppLogo';

type WidgetStyle = 'compact' | 'actions' | 'summary';
type WidgetTone = 'emerald' | 'dark' | 'light';

const WIDGET_PREFS_KEY = 'my_expense_widget_prefs_v1';

function loadWidgetPrefs(): { style: WidgetStyle; tone: WidgetTone } {
  try {
    const raw = localStorage.getItem(WIDGET_PREFS_KEY);
    if (!raw) return { style: 'actions', tone: 'emerald' };
    const parsed = JSON.parse(raw) as Partial<{ style: WidgetStyle; tone: WidgetTone }>;
    return {
      style:
        parsed.style === 'compact' || parsed.style === 'actions' || parsed.style === 'summary'
          ? parsed.style
          : 'actions',
      tone:
        parsed.tone === 'emerald' || parsed.tone === 'dark' || parsed.tone === 'light'
          ? parsed.tone
          : 'emerald',
    };
  } catch {
    return { style: 'actions', tone: 'emerald' };
  }
}

interface WidgetScreenProps {
  accounts: Account[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onQuickAdd: (type: TransactionType) => void;
  onOpenAccounts: () => void;
  onNotify: (message: string) => void;
}

export function WidgetScreen({
  accounts,
  transactions,
  currency,
  onQuickAdd,
  onOpenAccounts,
  onNotify,
}: WidgetScreenProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [prefs, setPrefs] = useState(loadWidgetPrefs);

  const updatePrefs = (partial: Partial<{ style: WidgetStyle; tone: WidgetTone }>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(WIDGET_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const currentMonthKey = getCurrentMonthKey();
  const monthTotal = calculateMonthTotal(transactions, currentMonthKey);
  const todayStats = calculateTodayStats(transactions);

  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );

  const totals = useMemo(() => {
    let total = 0;
    let cash = 0;
    let upi = 0;
    let bank = 0;
    for (const acc of accounts) {
      const bal = balances.get(acc.id) ?? 0;
      total += bal;
      if (acc.type === 'cash') cash += bal;
      else if (acc.type === 'upi') upi += bal;
      else if (acc.type === 'bank') bank += bal;
    }
    return { total, cash, upi, bank };
  }, [accounts, balances]);

  const handleInstall = async () => {
    const accepted = await install();
    if (accepted) {
      onNotify('My Expense added to your Home Screen.');
    }
  };

  const widgetSurfaceClass =
    prefs.tone === 'emerald'
      ? 'hero-card hero-sheen text-white border border-white/15'
      : prefs.tone === 'dark'
        ? 'bg-[#12161D] text-white border border-slate-700/80 shadow-xl'
        : 'bg-white text-slate-900 border border-slate-200/90 shadow-lg';

  const mutedTextClass =
    prefs.tone === 'emerald'
      ? 'text-teal-100/85'
      : prefs.tone === 'dark'
        ? 'text-slate-400'
        : 'text-slate-500';

  const chipBgClass =
    prefs.tone === 'emerald'
      ? 'bg-white/15 hover:bg-white/25 text-white border-white/15'
      : prefs.tone === 'dark'
        ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200';

  const subCardClass =
    prefs.tone === 'emerald'
      ? 'bg-white/12 border-white/12'
      : prefs.tone === 'dark'
        ? 'bg-[#1A202A] border-slate-800'
        : 'bg-slate-50 border-slate-200/75';

  return (
    <div className="animate-view-enter space-y-5 max-w-2xl">
      {/* Live Widget Preview */}
      <section className="space-y-3 animate-stagger-1">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
            Phone Home Widget Preview
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#14181F]">
            <button
              type="button"
              onClick={() => updatePrefs({ tone: 'emerald' })}
              aria-label="Teal widget style"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                prefs.tone === 'emerald'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-teal-400 border border-white/70" />
            </button>
            <button
              type="button"
              onClick={() => updatePrefs({ tone: 'light' })}
              aria-label="Light widget style"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                prefs.tone === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updatePrefs({ tone: 'dark' })}
              aria-label="Dark widget style"
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                prefs.tone === 'dark'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Simulated Phone Wallpaper Backdrop */}
        <div className="rounded-[32px] p-5 sm:p-7 bg-gradient-to-br from-slate-200/80 via-slate-100 to-teal-100/50 dark:from-[#12161E] dark:via-[#0E1218] dark:to-[#0C1D1B] border border-slate-200/80 dark:border-slate-800/80 flex items-center justify-center">
          <div
            className={`relative overflow-hidden w-full max-w-[360px] rounded-[26px] p-5 transition-all ${widgetSurfaceClass}`}
          >
            <div className="relative z-10 space-y-4">
              {/* Widget Header */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <AppLogo size="sm" />
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold leading-tight truncate">
                      My Expense
                    </p>
                    <p className={`text-[10px] font-medium leading-tight ${mutedTextClass}`}>
                      {formatMonthYear(currentMonthKey)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenAccounts}
                  className={`text-[11px] font-semibold tabular-nums cursor-pointer hover:underline ${mutedTextClass}`}
                >
                  Bal: {formatCurrency(totals.total, currency)}
                </button>
              </div>

              {/* Widget Body */}
              {prefs.style === 'compact' && (
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                      This Month
                    </p>
                    <p className="font-display text-3xl font-bold tracking-tight tabular-nums leading-tight mt-0.5">
                      {formatCurrency(monthTotal, currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                      Today
                    </p>
                    <p className="font-display text-lg font-bold tabular-nums leading-tight mt-0.5">
                      {formatCurrency(todayStats.total, currency)}
                    </p>
                  </div>
                </div>
              )}

              {prefs.style === 'actions' && (
                <>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                        This Month Spent
                      </p>
                      <p className="font-display text-3xl font-bold tracking-tight tabular-nums leading-tight mt-0.5">
                        {formatCurrency(monthTotal, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[10px] font-medium ${mutedTextClass}`}>Today</p>
                      <p className="font-display text-base font-bold tabular-nums">
                        {formatCurrency(todayStats.total, currency)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickAdd('expense')}
                      className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${chipBgClass}`}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                      <span>Expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickAdd('income')}
                      className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${chipBgClass}`}
                    >
                      <ArrowDownLeft className="w-3.5 h-3.5" />
                      <span>Income</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickAdd('transfer')}
                      className={`h-10 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer ${chipBgClass}`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>Transfer</span>
                    </button>
                  </div>
                </>
              )}

              {prefs.style === 'summary' && (
                <>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                        This Month
                      </p>
                      <p className="font-display text-2xl font-bold tracking-tight tabular-nums leading-tight mt-0.5">
                        {formatCurrency(monthTotal, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`text-[10px] font-semibold uppercase tracking-wider ${mutedTextClass}`}>
                        Today
                      </p>
                      <p className="font-display text-lg font-bold tabular-nums leading-tight mt-0.5">
                        {formatCurrency(todayStats.total, currency)}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className={`rounded-xl border p-2 ${subCardClass}`}>
                      <Banknote className={`w-3.5 h-3.5 mb-1 ${mutedTextClass}`} />
                      <p className={`text-[10px] leading-none ${mutedTextClass}`}>Cash</p>
                      <p className="text-xs font-bold tabular-nums truncate mt-1">
                        {formatCurrency(totals.cash, currency)}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-2 ${subCardClass}`}>
                      <Smartphone className={`w-3.5 h-3.5 mb-1 ${mutedTextClass}`} />
                      <p className={`text-[10px] leading-none ${mutedTextClass}`}>UPI</p>
                      <p className="text-xs font-bold tabular-nums truncate mt-1">
                        {formatCurrency(totals.upi, currency)}
                      </p>
                    </div>
                    <div className={`rounded-xl border p-2 ${subCardClass}`}>
                      <Landmark className={`w-3.5 h-3.5 mb-1 ${mutedTextClass}`} />
                      <p className={`text-[10px] leading-none ${mutedTextClass}`}>Bank</p>
                      <p className="text-xs font-bold tabular-nums truncate mt-1">
                        {formatCurrency(totals.bank, currency)}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Widget Style Switcher */}
        <div
          role="tablist"
          aria-label="Widget layout style"
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#14181F] border border-slate-200/60 dark:border-slate-800/80"
        >
          {(
            [
              { id: 'compact', label: 'Compact' },
              { id: 'actions', label: 'Quick Actions' },
              { id: 'summary', label: 'Accounts' },
            ] as { id: WidgetStyle; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={prefs.style === item.id}
              onClick={() => updatePrefs({ style: item.id })}
              className={`h-9 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                prefs.style === item.id
                  ? 'bg-white dark:bg-[#1E242E] text-teal-700 dark:text-teal-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Add to Phone Home Screen (Install PWA + App Shortcuts) */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card space-y-4 animate-stagger-2">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06]">
            {isInstalled ? <CheckCircle2 className="w-5 h-5" /> : <Download className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
              {isInstalled ? 'Added to Home Screen' : 'Add to Phone Home Screen'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              {isInstalled
                ? 'Long-press the My Expense icon on your phone home screen for instant Expense, Income, Transfer, and Account shortcuts.'
                : 'Install My Expense on your phone for offline access and quick long-press shortcuts right from your home screen.'}
            </p>
          </div>
        </div>

        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={handleInstall}
            className="w-full h-12 rounded-2xl hero-card text-white text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.99] transition-transform cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Install App &amp; Home Shortcuts</span>
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>How to add on iPhone / iPad</span>
            </p>
            <p>1. Tap the <strong>Share</strong> button in Safari toolbar.</p>
            <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
          </div>
        )}

        {!isInstalled && !isInstallable && !isIOS && (
          <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/70 dark:border-slate-800 p-4 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-semibold text-slate-900 dark:text-white">
              How to add on Android Chrome
            </p>
            <p>1. Tap the browser <strong>⋮ Menu</strong> button at top-right.</p>
            <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
            <p>3. Long-press the <strong>My Expense</strong> icon to pin quick shortcuts (Expense, Income, Transfer, Accounts).</p>
          </div>
        )}

        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed px-0.5">
          Note: Web apps support Home Screen installation and long-press quick shortcuts. A live resizable Android launcher widget requires packaging as a native APK.
        </p>
      </section>
    </div>
  );
}
