import { useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Plus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { getCategoryBarColor, getTransactionCategoryMeta } from '../constants/categories';
import {
  formatCurrency,
  formatDisplayDate,
  formatFullDate,
  formatMonthYear,
  formatShortMonthYear,
  getAvailableMonthKeys,
  getCurrentMonthKey,
  getDaysInMonth,
  getElapsedDaysForMonth,
  getMonthKey,
  getTodayISO,
  parseLocalDate,
} from '../lib/format';
import type { CurrencyCode, Transaction, TransactionCategoryId } from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';

interface StatisticsScreenProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  onSelectTransaction: (transaction: Transaction) => void;
  onAddExpense: () => void;
}

type ReportMode = 'daily' | 'weekly' | 'monthly' | 'all';

interface ChartBarDatum {
  key: string;
  label: string;
  tooltipLabel: string;
  amount: number;
  count: number;
}

const REPORT_MODES: { id: ReportMode; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'daily', label: '1 Day' },
];

const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function toLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysISO(dateISO: string, delta: number): string {
  const d = parseLocalDate(dateISO);
  d.setDate(d.getDate() + delta);
  return toLocalISO(d);
}

/** Returns Monday (start) and Sunday (end) ISO dates for the week containing `dateISO`. */
function getWeekRangeISO(dateISO: string): { startISO: string; endISO: string; days: string[] } {
  const d = parseLocalDate(dateISO);
  const jsDay = d.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  d.setDate(d.getDate() + mondayOffset);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(d);
    cur.setDate(d.getDate() + i);
    days.push(toLocalISO(cur));
  }
  return { startISO: days[0], endISO: days[6], days };
}

function formatShortDayMonth(dateISO: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
  }).format(parseLocalDate(dateISO));
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function StatisticsScreen({
  transactions,
  currency,
  onSelectTransaction,
  onAddExpense,
}: StatisticsScreenProps) {
  const todayISO = getTodayISO();
  const currentMonthKey = getCurrentMonthKey();

  const expenseTransactions = useMemo(
    () => transactions.filter((tx) => tx.type === 'expense'),
    [transactions],
  );
  const incomeTransactions = useMemo(
    () => transactions.filter((tx) => tx.type === 'income'),
    [transactions],
  );

  const monthOptions = useMemo(() => getAvailableMonthKeys(transactions), [transactions]);

  const [reportMode, setReportMode] = useState<ReportMode>('all');
  const [selectedDate, setSelectedDate] = useState<string>(() => todayISO);
  const [selectedWeekAnchor, setSelectedWeekAnchor] = useState<string>(() => todayISO);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => currentMonthKey);
  const [activeBarKey, setActiveBarKey] = useState<string | null>(null);

  const currentMonthIndex = monthOptions.indexOf(selectedMonth);
  const currentWeekRange = useMemo(() => getWeekRangeISO(todayISO), [todayISO]);
  const selectedWeekRange = useMemo(
    () => getWeekRangeISO(selectedWeekAnchor),
    [selectedWeekAnchor],
  );
  const selectedWeekSet = useMemo(() => new Set(selectedWeekRange.days), [selectedWeekRange]);

  const prevWeekRange = useMemo(
    () => getWeekRangeISO(addDaysISO(selectedWeekRange.startISO, -1)),
    [selectedWeekRange.startISO],
  );
  const prevWeekSet = useMemo(() => new Set(prevWeekRange.days), [prevWeekRange]);

  const isCurrentWeek = selectedWeekRange.startISO === currentWeekRange.startISO;
  const isLastWeek =
    selectedWeekRange.startISO === addDaysISO(currentWeekRange.startISO, -7);

  const filteredExpenses = useMemo(() => {
    if (reportMode === 'daily') {
      return expenseTransactions.filter((tx) => tx.date === selectedDate);
    }
    if (reportMode === 'weekly') {
      return expenseTransactions.filter((tx) => selectedWeekSet.has(tx.date));
    }
    if (reportMode === 'monthly') {
      return expenseTransactions.filter((tx) => getMonthKey(tx.date) === selectedMonth);
    }
    return expenseTransactions;
  }, [expenseTransactions, reportMode, selectedDate, selectedWeekSet, selectedMonth]);

  const sortedFilteredExpenses = useMemo(
    () =>
      [...filteredExpenses].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [filteredExpenses],
  );

  const totalIncome = useMemo(() => {
    const relevant =
      reportMode === 'daily'
        ? incomeTransactions.filter((tx) => tx.date === selectedDate)
        : reportMode === 'weekly'
          ? incomeTransactions.filter((tx) => selectedWeekSet.has(tx.date))
          : reportMode === 'monthly'
            ? incomeTransactions.filter((tx) => getMonthKey(tx.date) === selectedMonth)
            : incomeTransactions;
    return relevant.reduce((sum, tx) => sum + tx.amount, 0);
  }, [incomeTransactions, reportMode, selectedDate, selectedWeekSet, selectedMonth]);

  // Previous period expense total for comparison badge
  const previousPeriodExpense = useMemo(() => {
    if (reportMode === 'daily') {
      const prevISO = addDaysISO(selectedDate, -1);
      return expenseTransactions
        .filter((tx) => tx.date === prevISO)
        .reduce((sum, tx) => sum + tx.amount, 0);
    }
    if (reportMode === 'weekly') {
      return expenseTransactions
        .filter((tx) => prevWeekSet.has(tx.date))
        .reduce((sum, tx) => sum + tx.amount, 0);
    }
    if (reportMode === 'monthly') {
      const prevMonth = shiftMonthKey(selectedMonth, -1);
      return expenseTransactions
        .filter((tx) => getMonthKey(tx.date) === prevMonth)
        .reduce((sum, tx) => sum + tx.amount, 0);
    }
    return null;
  }, [expenseTransactions, reportMode, selectedDate, prevWeekSet, selectedMonth]);

  const stats = useMemo(() => {
    const total = filteredExpenses.reduce((sum, tx) => sum + tx.amount, 0);
    const count = filteredExpenses.length;

    let divisorDays = 1;
    if (reportMode === 'daily') {
      divisorDays = 1;
    } else if (reportMode === 'weekly') {
      if (isCurrentWeek) {
        const jsDay = new Date().getDay();
        divisorDays = jsDay === 0 ? 7 : jsDay;
      } else {
        divisorDays = 7;
      }
    } else if (reportMode === 'monthly') {
      divisorDays = getElapsedDaysForMonth(selectedMonth);
    } else {
      const uniqueDates = new Set(filteredExpenses.map((tx) => tx.date));
      divisorDays = Math.max(1, uniqueDates.size);
    }

    const dailyAverage = count > 0 ? total / divisorDays : 0;
    const avgPerEntry = count > 0 ? total / count : 0;

    let highestTransaction: Transaction | null = null;
    for (const tx of filteredExpenses) {
      if (!highestTransaction || tx.amount > highestTransaction.amount) {
        highestTransaction = tx;
      }
    }

    const categoryTotals = new Map<TransactionCategoryId, { amount: number; count: number }>();
    for (const tx of filteredExpenses) {
      const prev = categoryTotals.get(tx.category) ?? { amount: 0, count: 0 };
      categoryTotals.set(tx.category, {
        amount: prev.amount + tx.amount,
        count: prev.count + 1,
      });
    }

    const categories = Array.from(categoryTotals.entries())
      .map(([id, data]) => ({
        id,
        meta: getTransactionCategoryMeta(id),
        amount: data.amount,
        count: data.count,
        percent: total > 0 ? (data.amount / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const topCategory = categories[0] ?? null;

    let bars: ChartBarDatum[] = [];
    if (reportMode === 'daily') {
      // Show 7-day trend ending on selectedDate so user can visually compare & tap any day
      const dayTotals = new Map<string, { amount: number; count: number }>();
      const windowDays: string[] = [];
      for (let i = -6; i <= 0; i++) {
        windowDays.push(addDaysISO(selectedDate, i));
      }
      const windowSet = new Set(windowDays);
      for (const tx of expenseTransactions) {
        if (windowSet.has(tx.date)) {
          const prev = dayTotals.get(tx.date) ?? { amount: 0, count: 0 };
          dayTotals.set(tx.date, {
            amount: prev.amount + tx.amount,
            count: prev.count + 1,
          });
        }
      }
      bars = windowDays.map((iso) => {
        const data = dayTotals.get(iso) ?? { amount: 0, count: 0 };
        const dayNum = String(parseLocalDate(iso).getDate());
        const wk = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(
          parseLocalDate(iso),
        );
        return {
          key: iso,
          label: `${wk[0]}${dayNum}`,
          tooltipLabel: formatDisplayDate(iso),
          amount: data.amount,
          count: data.count,
        };
      });
    } else if (reportMode === 'weekly') {
      const dayTotals = new Map<string, { amount: number; count: number }>();
      for (const tx of filteredExpenses) {
        const prev = dayTotals.get(tx.date) ?? { amount: 0, count: 0 };
        dayTotals.set(tx.date, {
          amount: prev.amount + tx.amount,
          count: prev.count + 1,
        });
      }
      bars = selectedWeekRange.days.map((iso, idx) => {
        const data = dayTotals.get(iso) ?? { amount: 0, count: 0 };
        return {
          key: iso,
          label: SHORT_WEEKDAYS[idx],
          tooltipLabel: `${SHORT_WEEKDAYS[idx]}, ${formatShortDayMonth(iso)}`,
          amount: data.amount,
          count: data.count,
        };
      });
    } else if (reportMode === 'monthly') {
      const daysCount = getDaysInMonth(selectedMonth);
      const dayTotals = new Map<number, { amount: number; count: number }>();
      for (const tx of filteredExpenses) {
        const day = Number(tx.date.slice(8, 10));
        if (day >= 1 && day <= daysCount) {
          const prev = dayTotals.get(day) ?? { amount: 0, count: 0 };
          dayTotals.set(day, {
            amount: prev.amount + tx.amount,
            count: prev.count + 1,
          });
        }
      }
      bars = Array.from({ length: daysCount }, (_, idx) => {
        const day = idx + 1;
        const data = dayTotals.get(day) ?? { amount: 0, count: 0 };
        const dayStr = String(day).padStart(2, '0');
        return {
          key: `${selectedMonth}-${dayStr}`,
          label: String(day),
          tooltipLabel: `${day} ${formatMonthYear(selectedMonth)}`,
          amount: data.amount,
          count: data.count,
        };
      });
    } else {
      const monthlyTotals = new Map<string, { amount: number; count: number }>();
      for (const tx of expenseTransactions) {
        const mKey = getMonthKey(tx.date);
        const prev = monthlyTotals.get(mKey) ?? { amount: 0, count: 0 };
        monthlyTotals.set(mKey, {
          amount: prev.amount + tx.amount,
          count: prev.count + 1,
        });
      }
      const chronologicalKeys = Array.from(monthlyTotals.keys()).sort((a, b) =>
        a.localeCompare(b),
      );
      bars = chronologicalKeys.map((key) => {
        const data = monthlyTotals.get(key) ?? { amount: 0, count: 0 };
        return {
          key,
          label: formatShortMonthYear(key),
          tooltipLabel: formatMonthYear(key),
          amount: data.amount,
          count: data.count,
        };
      });
    }

    const maxBarAmount = bars.reduce((max, b) => Math.max(max, b.amount), 0);
    const peakBar = bars.reduce<ChartBarDatum | null>(
      (best, b) => (b.amount > 0 && (!best || b.amount > best.amount) ? b : best),
      null,
    );

    return {
      total,
      count,
      dailyAverage,
      avgPerEntry,
      divisorDays,
      highestTransaction,
      categories,
      topCategory,
      bars,
      maxBarAmount,
      peakBar,
    };
  }, [
    filteredExpenses,
    expenseTransactions,
    reportMode,
    selectedDate,
    selectedWeekRange,
    selectedMonth,
    isCurrentWeek,
  ]);

  const activeBar =
    reportMode === 'daily'
      ? stats.bars.find((b) => b.key === selectedDate) ?? null
      : stats.bars.find((b) => b.key === activeBarKey) ?? stats.peakBar ?? null;

  const periodTitle = useMemo(() => {
    if (reportMode === 'daily') {
      return formatDisplayDate(selectedDate);
    }
    if (reportMode === 'weekly') {
      const rangeText = `${formatShortDayMonth(selectedWeekRange.startISO)} – ${formatShortDayMonth(selectedWeekRange.endISO)}`;
      if (isCurrentWeek) return `This Week · ${rangeText}`;
      if (isLastWeek) return `Last Week · ${rangeText}`;
      return rangeText;
    }
    if (reportMode === 'monthly') {
      return formatMonthYear(selectedMonth);
    }
    return 'All Time';
  }, [reportMode, selectedDate, selectedWeekRange, selectedMonth, isCurrentWeek, isLastWeek]);

  const heroLabel = useMemo(() => {
    if (reportMode === 'daily') return `1 Day Report · ${periodTitle}`;
    if (reportMode === 'weekly') return `Weekly Report · ${periodTitle}`;
    if (reportMode === 'monthly') return `Monthly Report · ${periodTitle}`;
    return 'Total Spent · All Time';
  }, [reportMode, periodTitle]);

  const comparisonLabel = useMemo(() => {
    if (reportMode === 'daily') return 'yesterday';
    if (reportMode === 'weekly') return 'last week';
    if (reportMode === 'monthly') return 'last month';
    return '';
  }, [reportMode]);

  const diffFromPrev =
    previousPeriodExpense !== null ? stats.total - previousPeriodExpense : null;

  const handleModeChange = (mode: ReportMode) => {
    setReportMode(mode);
    setActiveBarKey(null);
  };

  const handlePrevPeriod = () => {
    setActiveBarKey(null);
    if (reportMode === 'daily') {
      setSelectedDate((prev) => addDaysISO(prev, -1));
    } else if (reportMode === 'weekly') {
      setSelectedWeekAnchor((prev) => addDaysISO(prev, -7));
    } else if (reportMode === 'monthly') {
      if (currentMonthIndex < monthOptions.length - 1) {
        setSelectedMonth(monthOptions[currentMonthIndex + 1]);
      }
    }
  };

  const handleNextPeriod = () => {
    setActiveBarKey(null);
    if (reportMode === 'daily') {
      if (selectedDate < todayISO) {
        setSelectedDate((prev) => {
          const next = addDaysISO(prev, 1);
          return next > todayISO ? todayISO : next;
        });
      }
    } else if (reportMode === 'weekly') {
      if (!isCurrentWeek) {
        setSelectedWeekAnchor((prev) => {
          const next = addDaysISO(prev, 7);
          return next > todayISO ? todayISO : next;
        });
      }
    } else if (reportMode === 'monthly') {
      if (currentMonthIndex > 0) {
        setSelectedMonth(monthOptions[currentMonthIndex - 1]);
      }
    }
  };

  const isNextDisabled =
    reportMode === 'daily'
      ? selectedDate >= todayISO
      : reportMode === 'weekly'
        ? isCurrentWeek
        : reportMode === 'monthly'
          ? currentMonthIndex <= 0
          : true;

  const isPrevDisabled =
    reportMode === 'monthly'
      ? currentMonthIndex >= monthOptions.length - 1
      : reportMode === 'all';

  return (
    <div className="animate-view-enter space-y-5">
      {/* Report Mode Switcher: All / Monthly / Weekly / 1 Day */}
      <div
        role="tablist"
        aria-label="Expense report period"
        className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 surface-card"
      >
        {REPORT_MODES.map((m) => {
          const active = reportMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleModeChange(m.id)}
              className={`h-10 rounded-xl text-xs sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap active:scale-[0.97] ${
                active
                  ? 'bg-teal-700 dark:bg-teal-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Period Navigator */}
      {reportMode !== 'all' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevPeriod}
            disabled={isPrevDisabled}
            aria-label={`Previous ${reportMode} period`}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 surface-card"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {reportMode === 'daily' ? (
            <div className="relative flex-1 min-w-0">
              <input
                type="date"
                value={selectedDate}
                max={todayISO}
                onChange={(e) => {
                  if (e.target.value) {
                    setSelectedDate(e.target.value > todayISO ? todayISO : e.target.value);
                    setActiveBarKey(null);
                  }
                }}
                aria-label="Select date for 1 day report"
                className="w-full h-11 px-4 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white text-center focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer surface-card"
              />
            </div>
          ) : reportMode === 'weekly' ? (
            <div className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 flex items-center justify-center surface-card">
              <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {periodTitle}
              </span>
            </div>
          ) : (
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setActiveBarKey(null);
              }}
              aria-label="Select month for report"
              className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer surface-card"
            >
              {monthOptions.map((key) => (
                <option key={key} value={key}>
                  {formatMonthYear(key)}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleNextPeriod}
            disabled={isNextDisabled}
            aria-label={`Next ${reportMode} period`}
            className="min-w-[44px] min-h-[44px] rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0 surface-card"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Quick jump back to Today / This Week when browsing past dates */}
      {reportMode === 'daily' && selectedDate !== todayISO && (
        <div className="flex justify-center -mt-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDate(todayISO);
              setActiveBarKey(null);
            }}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            Jump back to Today
          </button>
        </div>
      )}
      {reportMode === 'weekly' && !isCurrentWeek && (
        <div className="flex justify-center -mt-2">
          <button
            type="button"
            onClick={() => {
              setSelectedWeekAnchor(todayISO);
              setActiveBarKey(null);
            }}
            className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            Jump back to This Week
          </button>
        </div>
      )}

      {/* Summary Hero Card (always visible for clear 1-day/weekly/monthly feedback) */}
      <section className="relative overflow-hidden rounded-[28px] hero-card text-white p-6 sm:p-7">
        <svg
          aria-hidden="true"
          viewBox="0 0 220 220"
          className="pointer-events-none absolute -right-14 -top-14 w-52 h-52 text-white/[0.08]"
          fill="none"
        >
          <circle cx="110" cy="110" r="95" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="110" cy="110" r="64" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="110" cy="110" r="34" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        <div className="relative z-10">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-teal-100/90 uppercase mb-2">
            {heroLabel}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <p className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] tabular-nums leading-tight">
              {formatCurrency(stats.total, currency)}
            </p>
            {diffFromPrev !== null && previousPeriodExpense !== null && (stats.total > 0 || previousPeriodExpense > 0) && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/95 bg-white/14 px-2.5 py-1 rounded-lg backdrop-blur-xs tabular-nums">
                {diffFromPrev > 0 ? (
                  <TrendingUp className="w-3.5 h-3.5 text-amber-200" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5 text-emerald-200" />
                )}
                <span>
                  {diffFromPrev === 0
                    ? `Same as ${comparisonLabel}`
                    : `${formatCurrency(Math.abs(diffFromPrev), currency)} ${
                        diffFromPrev > 0 ? 'more' : 'less'
                      } vs ${comparisonLabel}`}
                </span>
              </div>
            )}
          </div>
          <p className="text-xs sm:text-sm text-teal-100/85 mt-2.5 tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span>
              {stats.count} {stats.count === 1 ? 'expense' : 'expenses'}
            </span>
            {totalIncome > 0 && (
              <span>· Income: {formatCurrency(totalIncome, currency)}</span>
            )}
            {stats.topCategory && (
              <span className="inline-flex items-center gap-1">
                <span>· Top:</span>
                <span className="emoji-apple text-[13px] leading-none">
                  {stats.topCategory.meta.emoji}
                </span>
                <span>
                  {stats.topCategory.meta.label} ({Math.round(stats.topCategory.percent)}%)
                </span>
              </span>
            )}
          </p>
        </div>
      </section>

      {stats.count === 0 && totalIncome === 0 && reportMode !== 'daily' ? (
        <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-12 text-center surface-card">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-6 h-6" />
          </div>
          <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200 mb-1.5">
            No expenses found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            {reportMode === 'weekly'
              ? `No transactions recorded in ${periodTitle}.`
              : reportMode === 'monthly'
                ? `No transactions recorded in ${formatMonthYear(selectedMonth)}.`
                : 'Add expenses or income to see your spending charts and breakdown.'}
          </p>
          <button
            type="button"
            onClick={onAddExpense}
            className="h-11 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Add Expense</span>
          </button>
        </div>
      ) : (
        <>
          {/* KPI Pair */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-4 sm:p-5 surface-card min-w-0">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                {reportMode === 'daily' ? 'Avg / Expense' : 'Daily Average'}
              </p>
              <p className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums truncate">
                {formatCurrency(
                  reportMode === 'daily' ? stats.avgPerEntry : stats.dailyAverage,
                  currency,
                )}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                {reportMode === 'daily'
                  ? previousPeriodExpense !== null
                    ? `Yesterday: ${formatCurrency(previousPeriodExpense, currency)}`
                    : formatFullDate(selectedDate)
                  : reportMode === 'all'
                    ? `Across ${stats.divisorDays} active ${stats.divisorDays === 1 ? 'day' : 'days'}`
                    : `Over ${stats.divisorDays} ${stats.divisorDays === 1 ? 'day' : 'days'}`}
              </p>
            </section>

            <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-4 sm:p-5 surface-card min-w-0">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Highest Expense
              </p>
              {stats.highestTransaction ? (
                <button
                  type="button"
                  onClick={() => onSelectTransaction(stats.highestTransaction!)}
                  className="w-full text-left group cursor-pointer"
                >
                  <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums truncate group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                    {formatCurrency(stats.highestTransaction.amount, currency)}
                  </p>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                    {stats.highestTransaction.title} ·{' '}
                    {formatDisplayDate(stats.highestTransaction.date)}
                  </p>
                </button>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400 pt-1">No expenses</p>
              )}
            </section>
          </div>

          {/* Spending Trend Bar Chart (Always shown for daily/weekly when bars exist) */}
          {stats.bars.length > 0 && (stats.count > 0 || reportMode === 'daily') && (
            <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
                    {reportMode === 'daily'
                      ? 'Last 7 Days Comparison'
                      : reportMode === 'weekly'
                        ? 'Weekly Spending (Mon – Sun)'
                        : reportMode === 'monthly'
                          ? 'Daily Spending Trend'
                          : 'Monthly Spending Trend'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {reportMode === 'daily'
                      ? 'Tap any bar to switch day'
                      : 'Expenses only · Tap any bar for details'}
                  </p>
                </div>
                {activeBar && (
                  <div className="text-right">
                    <p className="text-sm font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                      {formatCurrency(activeBar.amount, currency)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeBar.tooltipLabel}
                      {activeBar.count > 0
                        ? ` · ${activeBar.count} ${activeBar.count === 1 ? 'entry' : 'entries'}`
                        : ''}
                    </p>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto no-scrollbar pb-1">
                <div
                  className={`flex items-end h-44 gap-1.5 sm:gap-2 ${
                    reportMode === 'monthly' ? 'min-w-[420px] sm:min-w-full' : 'min-w-full'
                  }`}
                  role="img"
                  aria-label="Spending bar chart"
                >
                  {stats.bars.map((bar) => {
                    const ratio =
                      stats.maxBarAmount > 0 ? bar.amount / stats.maxBarAmount : 0;
                    const heightPct = bar.amount > 0 ? Math.max(8, Math.round(ratio * 100)) : 3;
                    const isActive =
                      reportMode === 'daily'
                        ? bar.key === selectedDate
                        : activeBar?.key === bar.key;
                    const showLabel =
                      reportMode !== 'monthly' ||
                      stats.bars.length <= 12 ||
                      Number(bar.label) === 1 ||
                      Number(bar.label) % 5 === 0 ||
                      Number(bar.label) === stats.bars.length;

                    return (
                      <button
                        key={bar.key}
                        type="button"
                        onClick={() => {
                          if (reportMode === 'daily') {
                            setSelectedDate(bar.key);
                          } else {
                            setActiveBarKey(bar.key);
                          }
                        }}
                        aria-label={`${bar.tooltipLabel}: ${formatCurrency(bar.amount, currency)}`}
                        className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer focus:outline-none"
                      >
                        <div className="w-full flex-1 flex items-end justify-center">
                          <div
                            style={{ height: `${heightPct}%` }}
                            className={`w-full max-w-[38px] rounded-t-lg transition-all duration-200 ${
                              bar.amount === 0
                                ? isActive
                                  ? 'bg-teal-200 dark:bg-teal-500/35'
                                  : 'bg-slate-100 dark:bg-slate-800/80'
                                : isActive
                                  ? 'bg-teal-700 dark:bg-teal-400 shadow-xs'
                                  : 'bg-teal-500/45 dark:bg-teal-500/40 group-hover:bg-teal-600/80 dark:group-hover:bg-teal-400/80'
                            }`}
                          />
                        </div>
                        <span
                          className={`text-[10px] tabular-nums leading-none h-3 whitespace-nowrap ${
                            isActive
                              ? 'font-bold text-teal-700 dark:text-teal-400'
                              : showLabel
                                ? 'text-slate-500 dark:text-slate-400'
                                : 'opacity-0 select-none'
                          }`}
                        >
                          {bar.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Empty state for selected 1 day */}
          {reportMode === 'daily' && stats.count === 0 && (
            <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-10 text-center surface-card">
              <p className="text-[15px] font-semibold text-slate-800 dark:text-slate-200 mb-1">
                No expenses on {formatDisplayDate(selectedDate)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Tap any bar above to check another day or record a new expense.
              </p>
              <button
                type="button"
                onClick={onAddExpense}
                className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>Add Expense</span>
              </button>
            </div>
          )}

          {/* Category Breakdown */}
          {stats.categories.length > 0 && (
            <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card">
              <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white mb-4">
                Category Breakdown
              </h2>

              <div className="space-y-4">
                {stats.categories.map((cat) => {
                  const barColor = getCategoryBarColor(cat.id);

                  return (
                    <div key={cat.id} className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CategoryBadge
                            emoji={cat.meta.emoji}
                            iconBg={cat.meta.iconBg}
                            size="md"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {cat.meta.label}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {cat.count} {cat.count === 1 ? 'expense' : 'expenses'} ·{' '}
                              {cat.percent.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                          {formatCurrency(cat.amount, currency)}
                        </p>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          style={{ width: `${Math.max(2, cat.percent)}%` }}
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Detailed Expense List for 1 Day & Weekly Reports */}
          {(reportMode === 'daily' || reportMode === 'weekly') &&
            sortedFilteredExpenses.length > 0 && (
              <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
                <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
                    {reportMode === 'daily' ? 'Day Expenses' : 'Week Expenses'}
                  </h2>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    {sortedFilteredExpenses.length}{' '}
                    {sortedFilteredExpenses.length === 1 ? 'item' : 'items'}
                  </span>
                </div>

                <div>
                  {sortedFilteredExpenses.map((tx, idx) => {
                    const meta = getTransactionCategoryMeta(tx.category);
                    return (
                      <div key={tx.id}>
                        <button
                          type="button"
                          onClick={() => onSelectTransaction(tx)}
                          className="w-full px-4 sm:px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50/90 dark:hover:bg-white/[0.03] active:bg-slate-100/80 transition-colors cursor-pointer"
                        >
                          <CategoryBadge
                            emoji={meta.emoji}
                            iconBg={meta.iconBg}
                            size="md"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {tx.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                              {meta.label} · {formatDisplayDate(tx.date)}
                            </p>
                          </div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                            −{formatCurrency(tx.amount, currency)}
                          </p>
                        </button>
                        {idx < sortedFilteredExpenses.length - 1 && (
                          <div className="h-px bg-slate-100 dark:bg-slate-800/75 ml-[68px] mr-4 sm:mr-5" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
        </>
      )}
    </div>
  );
}
