import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getTransactionCategoryMeta } from '../constants/categories';
import {
  formatCurrency,
  formatFullDate,
  formatMonthYear,
  getCurrentMonthKey,
  getDaysInMonth,
  getMonthKey,
  getTodayISO,
} from '../lib/format';
import type { Account, CurrencyCode, Transaction } from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';

interface MoneyCalendarScreenProps {
  accounts: Account[];
  transactions: Transaction[];
  currency: CurrencyCode;
  onSelectTransaction: (tx: Transaction) => void;
  onAddForDate: (dateISO: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatCompactAmount(val: number): string {
  if (val >= 100000) return `${(val / 100000).toFixed(val >= 1000000 ? 0 : 1)}L`;
  if (val >= 1000) return `${(val / 1000).toFixed(val >= 10000 ? 0 : 1)}k`;
  return String(Math.round(val));
}

export function MoneyCalendarScreen({
  accounts,
  transactions,
  currency,
  onSelectTransaction,
  onAddForDate,
}: MoneyCalendarScreenProps) {
  const todayISO = getTodayISO();
  const currentMonthKey = getCurrentMonthKey();
  const [monthKey, setMonthKey] = useState(currentMonthKey);
  const [selectedDate, setSelectedDate] = useState(todayISO);

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts],
  );

  const { dayTotals, monthIncome, monthExpense } = useMemo(() => {
    const totals = new Map<string, { income: number; expense: number }>();
    let inc = 0;
    let exp = 0;
    for (const tx of transactions) {
      if (getMonthKey(tx.date) !== monthKey || !Number.isFinite(tx.amount)) continue;
      if (tx.type === 'transfer' || tx.type === 'lending') continue;
      const entry = totals.get(tx.date) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') {
        entry.income += tx.amount;
        inc += tx.amount;
      } else {
        entry.expense += tx.amount;
        exp += tx.amount;
      }
      totals.set(tx.date, entry);
    }
    return { dayTotals: totals, monthIncome: inc, monthExpense: exp };
  }, [transactions, monthKey]);

  const calendarCells = useMemo(() => {
    const [y, m] = monthKey.split('-').map(Number);
    const firstWeekday = new Date(y, (m || 1) - 1, 1).getDay();
    const totalDays = getDaysInMonth(monthKey);
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push(`${monthKey}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [monthKey]);

  const selectedDayTxs = useMemo(
    () => transactions.filter((tx) => tx.date === selectedDate),
    [transactions, selectedDate],
  );

  const selectedDaySummary = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of selectedDayTxs) {
      if (tx.type === 'income') inc += tx.amount;
      else if (tx.type === 'expense') exp += tx.amount;
    }
    return { income: inc, expense: exp };
  }, [selectedDayTxs]);

  const handleMonthChange = (delta: number) => {
    const next = shiftMonthKey(monthKey, delta);
    setMonthKey(next);
    setSelectedDate(next === currentMonthKey ? todayISO : `${next}-01`);
  };

  const monthNet = monthIncome - monthExpense;

  return (
    <div className="animate-view-enter space-y-5 max-w-3xl">
      {/* Month Switcher */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-1 surface-card">
          <button
            type="button"
            onClick={() => handleMonthChange(-1)}
            aria-label="Previous month"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-sm font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            {formatMonthYear(monthKey)}
          </span>
          <button
            type="button"
            onClick={() => handleMonthChange(1)}
            aria-label="Next month"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {(monthKey !== currentMonthKey || selectedDate !== todayISO) && (
          <button
            type="button"
            onClick={() => {
              setMonthKey(currentMonthKey);
              setSelectedDate(todayISO);
            }}
            className="h-9 px-3.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 text-xs font-semibold cursor-pointer hover:bg-teal-100/80 transition-colors whitespace-nowrap"
          >
            Today
          </button>
        )}
      </div>

      {/* Monthly Summary Strip */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-3 sm:p-4 surface-card min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Income</p>
          <p className="font-display text-sm sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums truncate mt-0.5">
            {formatCurrency(monthIncome, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-3 sm:p-4 surface-card min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Expense</p>
          <p className="font-display text-sm sm:text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums truncate mt-0.5">
            {formatCurrency(monthExpense, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-3 sm:p-4 surface-card min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Net</p>
          <p
            className={`font-display text-sm sm:text-lg font-bold tabular-nums truncate mt-0.5 ${
              monthNet < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatCurrency(monthNet, currency)}
          </p>
        </div>
      </section>

      {/* Calendar Grid */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-3 sm:p-5 surface-card">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center text-[11px] font-semibold text-slate-400 dark:text-slate-500 py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {calendarCells.map((dateISO, idx) => {
            if (!dateISO) {
              return <div key={`empty-${idx}`} className="min-h-[54px] sm:min-h-[64px]" />;
            }
            const dayNum = Number(dateISO.slice(8, 10));
            const stats = dayTotals.get(dateISO);
            const isToday = dateISO === todayISO;
            const isSelected = dateISO === selectedDate;

            return (
              <button
                key={dateISO}
                type="button"
                onClick={() => setSelectedDate(dateISO)}
                aria-label={formatFullDate(dateISO)}
                aria-pressed={isSelected}
                className={`min-h-[54px] sm:min-h-[64px] p-1 sm:p-1.5 rounded-xl sm:rounded-2xl border flex flex-col items-center justify-start gap-0.5 transition-all cursor-pointer overflow-hidden ${
                  isSelected
                    ? 'bg-teal-50 dark:bg-teal-500/15 border-teal-600 dark:border-teal-400 ring-1 ring-teal-500/20'
                    : isToday
                      ? 'bg-slate-50 dark:bg-[#0E1218] border-teal-500/50 dark:border-teal-400/50'
                      : 'bg-transparent border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`text-xs font-semibold leading-none w-5 h-5 rounded-full flex items-center justify-center tabular-nums ${
                    isToday
                      ? 'bg-teal-700 dark:bg-teal-500 text-white'
                      : isSelected
                        ? 'text-teal-800 dark:text-teal-300'
                        : 'text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {dayNum}
                </span>

                {stats && (
                  <div className="flex flex-col items-center leading-tight w-full mt-0.5">
                    {stats.income > 0 && (
                      <span className="text-[9px] sm:text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums truncate max-w-full">
                        +{formatCompactAmount(stats.income)}
                      </span>
                    )}
                    {stats.expense > 0 && (
                      <span className="text-[9px] sm:text-[10px] font-semibold text-rose-600 dark:text-rose-400 tabular-nums truncate max-w-full">
                        -{formatCompactAmount(stats.expense)}
                      </span>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Day Entries */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div className="min-w-0">
            <h2 className="font-display text-[16px] font-bold text-slate-900 dark:text-white truncate">
              {formatFullDate(selectedDate)}
            </h2>
            {(selectedDaySummary.income > 0 || selectedDaySummary.expense > 0) && (
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                {selectedDaySummary.income > 0 && (
                  <span className="text-emerald-600 dark:text-emerald-400 mr-2.5">
                    +{formatCurrency(selectedDaySummary.income, currency)}
                  </span>
                )}
                {selectedDaySummary.expense > 0 && (
                  <span className="text-rose-600 dark:text-rose-400">
                    -{formatCurrency(selectedDaySummary.expense, currency)}
                  </span>
                )}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onAddForDate(selectedDate)}
            className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
            <span>Add</span>
          </button>
        </div>

        {selectedDayTxs.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-5 py-7 text-center surface-card">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
              No entries on this day
            </p>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
            {selectedDayTxs.map((tx, idx) => {
              const meta = getTransactionCategoryMeta(tx.category);
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const isLending = tx.type === 'lending';
              const isBorrowed = isLending && tx.lendingDirection === 'borrowed';
              const fromAcc = accountNames.get(tx.accountId) ?? 'Account';
              const toAcc = tx.toAccountId ? accountNames.get(tx.toAccountId) ?? 'Account' : '';

              return (
                <div key={tx.id}>
                  <button
                    type="button"
                    onClick={() => onSelectTransaction(tx)}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors cursor-pointer"
                  >
                    <CategoryBadge emoji={meta.emoji} iconBg={meta.iconBg} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">
                        {tx.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {isTransfer
                          ? `${fromAcc} → ${toAcc}`
                          : isLending
                            ? `${meta.label} · ${isBorrowed ? 'Borrowed' : 'Lent'} · ${fromAcc}`
                            : `${meta.label} · ${fromAcc}`}
                      </p>
                    </div>
                    <p
                      className={`text-[14px] font-bold tabular-nums shrink-0 ${
                        isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isTransfer
                            ? 'text-sky-600 dark:text-sky-400'
                            : isLending
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {isIncome || isBorrowed ? '+' : isTransfer ? '' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </p>
                  </button>
                  {idx < selectedDayTxs.length - 1 && (
                    <div className="h-px bg-slate-100 dark:bg-slate-800/75 ml-[68px] mr-4 sm:mr-5" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
