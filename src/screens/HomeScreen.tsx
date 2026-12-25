import { useMemo } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  Eye,
  EyeOff,
  Plus,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { ACCOUNT_TYPE_MAP } from '../constants/categories';
import {
  calculateAccountBalances,
  calculateMonthTotal,
  calculateTodayStats,
  formatCurrency,
  formatHeaderDate,
  formatMonthYear,
  formatPrivateBalance,
  getCurrentMonthKey,
  getElapsedDaysForMonth,
} from '../lib/format';
import type { Account, AccountType, CurrencyCode, Transaction } from '../types/expense';
import { TransactionRow } from '../components/TransactionRow';

const ACCOUNT_CARD_STYLES: Record<
  AccountType,
  { gradient: string; glow: string }
> = {
  bank: {
    gradient: 'bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900',
    glow: 'shadow-[0_12px_26px_-12px_rgba(67,56,202,0.55)]',
  },
  upi: {
    gradient: 'bg-gradient-to-br from-violet-600 via-purple-700 to-indigo-950',
    glow: 'shadow-[0_12px_26px_-12px_rgba(124,58,237,0.55)]',
  },
  cash: {
    gradient: 'bg-gradient-to-br from-teal-600 via-teal-700 to-teal-950',
    glow: 'shadow-[0_12px_26px_-12px_var(--hero-shadow)]',
  },
  card: {
    gradient: 'bg-gradient-to-br from-slate-800 via-slate-900 to-zinc-950',
    glow: 'shadow-[0_12px_26px_-12px_rgba(15,23,42,0.55)]',
  },
  other: {
    gradient: 'bg-gradient-to-br from-sky-600 via-cyan-700 to-slate-900',
    glow: 'shadow-[0_12px_26px_-12px_rgba(2,132,199,0.52)]',
  },
};

interface HomeScreenProps {
  accounts: Account[];
  transactions: Transaction[];
  currency: CurrencyCode;
  privacyHidden?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  onTogglePrivacy?: () => void;
  onViewAllTransactions: () => void;
  onOpenAccounts: () => void;
  onViewAccountTransactions: (accountId: string) => void;
  onAddExpense: () => void;
  onSelectTransaction: (transaction: Transaction) => void;
}

export function HomeScreen({
  accounts,
  transactions,
  currency,
  privacyHidden = false,
  privacyMaskStyle = 'dots',
  onTogglePrivacy,
  onViewAllTransactions,
  onOpenAccounts,
  onViewAccountTransactions,
  onAddExpense,
  onSelectTransaction,
}: HomeScreenProps) {
  const useBlur = privacyHidden && privacyMaskStyle === 'blur';
  const formatAccountBal = (amount: number) =>
    formatPrivateBalance(amount, currency, privacyHidden, privacyMaskStyle);
  const currentMonthKey = getCurrentMonthKey();
  const monthTotal = calculateMonthTotal(transactions, currentMonthKey);
  const todayStats = calculateTodayStats(transactions);
  const elapsedDays = getElapsedDaysForMonth(currentMonthKey);
  const dailyAverage = elapsedDays > 0 ? monthTotal / elapsedDays : 0;
  const recentTransactions = transactions.slice(0, 5);

  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts],
  );

  return (
    <div className="animate-view-enter">
      <div className="space-y-4 sm:space-y-5">
        {/* Main Monthly Summary Card */}
        <section
          aria-label="Monthly expense summary"
          className="relative overflow-hidden rounded-[28px] hero-card hero-sheen text-white p-6 sm:p-8"
        >
          {/* Subtle geometric accent rings */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 220"
            className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 text-white/[0.08]"
            fill="none"
          >
            <circle cx="110" cy="110" r="95" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="110" cy="110" r="64" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="110" cy="110" r="34" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2 mb-3">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-teal-100/90 uppercase">
                This Month&apos;s Expense
              </p>
              <p className="text-xs font-medium text-teal-50/85 whitespace-nowrap">
                {formatMonthYear(currentMonthKey)}
              </p>
            </div>
            <p className="font-display text-4xl sm:text-[46px] font-bold tracking-[-0.03em] tabular-nums leading-none mb-3">
              {formatCurrency(monthTotal, currency)}
            </p>
            <p className="text-xs sm:text-[13px] text-teal-100/80 font-medium">
              {formatHeaderDate()}
            </p>
          </div>
        </section>

        {/* Today & Daily Average Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 animate-stagger-1">
          <section
            aria-label="Today's expense"
            className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-4 sm:p-5 surface-card min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Today
              </p>
              <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                <CalendarDays className="w-3.5 h-3.5" strokeWidth={2.2} />
              </div>
            </div>
            <p className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white tabular-nums truncate leading-tight">
              {formatCurrency(todayStats.total, currency)}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
              {todayStats.count === 0
                ? 'No expenses today'
                : `${todayStats.count} ${todayStats.count === 1 ? 'expense' : 'expenses'}`}
            </p>
          </section>

          <section
            aria-label="Daily average expense"
            className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-4 sm:p-5 surface-card min-w-0"
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Daily Average
              </p>
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <TrendingUp className="w-3.5 h-3.5" strokeWidth={2.2} />
              </div>
            </div>
            <p className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white tabular-nums truncate leading-tight">
              {formatCurrency(dailyAverage, currency)}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
              Avg over {elapsedDays} {elapsedDays === 1 ? 'day' : 'days'}
            </p>
          </section>
        </div>

        {/* My Accounts & Balances */}
        <section aria-label="My account balances" className="pt-1 animate-stagger-2">
          <div className="flex items-center justify-between mb-2.5 px-0.5">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
                My Accounts
              </h2>
              {onTogglePrivacy && (
                <button
                  type="button"
                  onClick={onTogglePrivacy}
                  aria-label={privacyHidden ? 'Show account balances' : 'Hide account balances'}
                  title={privacyHidden ? 'Show account balances' : 'Hide account balances'}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer active:scale-92 shrink-0 ${
                    privacyHidden
                      ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400'
                      : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {privacyHidden ? (
                    <EyeOff className="w-4 h-4" strokeWidth={2.2} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={2.2} />
                  )}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={onOpenAccounts}
              className="min-h-[36px] pl-3 pr-1 -mr-1 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Manage</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 -mx-0.5 px-0.5 sm:grid sm:grid-cols-2 md:grid-cols-3 sm:overflow-visible sm:pb-0">
            {accounts.map((acc) => {
              const typeMeta = ACCOUNT_TYPE_MAP[acc.type] ?? ACCOUNT_TYPE_MAP.other;
              const cardTheme = ACCOUNT_CARD_STYLES[acc.type] ?? ACCOUNT_CARD_STYLES.other;
              const Icon = typeMeta.icon;
              const bal = balances.get(acc.id) ?? 0;

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onViewAccountTransactions(acc.id)}
                  className={`group relative overflow-hidden snap-start min-w-[194px] sm:min-w-0 shrink-0 rounded-3xl ${cardTheme.gradient} ${cardTheme.glow} text-white p-4.5 text-left border border-white/15 ring-1 ring-black/5 dark:ring-white/10 active:scale-[0.985] transition-all duration-200 cursor-pointer`}
                >
                  {/* Decorative subtle card arcs */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 140 140"
                    className="pointer-events-none absolute -right-7 -bottom-7 w-32 h-32 text-white/[0.08] transition-transform duration-300 group-hover:scale-110"
                    fill="none"
                  >
                    <circle cx="70" cy="70" r="56" stroke="currentColor" strokeWidth="1.5" />
                    <circle cx="70" cy="70" r="34" stroke="currentColor" strokeWidth="1.5" />
                  </svg>

                  {/* Top glare line */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
                  />

                  <div className="relative z-10 flex items-center justify-between gap-2 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 text-white flex items-center justify-center shrink-0">
                      <Icon className="w-[18px] h-[18px]" strokeWidth={2.1} />
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-medium text-white/75 shrink-0">
                      <span>{typeMeta.shortLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-70 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </div>

                  <div className="relative z-10 min-w-0">
                    <p className="text-[13px] font-medium text-white/80 truncate leading-tight">
                      {acc.name}
                    </p>
                    <p
                      className={`font-display text-[21px] font-bold tabular-nums tracking-tight truncate mt-1 leading-tight transition-[filter] duration-200 ${
                        bal < 0 ? 'text-rose-200' : 'text-white'
                      } ${useBlur ? 'privacy-blur-amount' : ''}`}
                    >
                      {formatAccountBal(bal)}
                    </p>
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onOpenAccounts}
              className="snap-start min-w-[148px] sm:min-w-0 shrink-0 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-[#14181F]/70 hover:bg-white dark:hover:bg-[#14181F] hover:border-teal-600/60 dark:hover:border-teal-500/60 p-4.5 flex flex-col items-center justify-center gap-2 text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 active:scale-[0.985] transition-all cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <Plus className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold whitespace-nowrap">Add Account</span>
            </button>
          </div>
        </section>

        {/* Recent Transactions */}
        <section aria-label="Recent transactions" className="pt-1 animate-stagger-3">
          <div className="flex items-center justify-between mb-3 px-0.5">
            <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
              Recent Transactions
            </h2>
            <button
              type="button"
              onClick={onViewAllTransactions}
              className="min-h-[40px] pl-3 pr-1 -mr-1 text-sm font-semibold text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 flex items-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-12 text-center surface-card">
              <div className="w-13 h-13 rounded-2xl bg-slate-100 dark:bg-slate-800/80 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-4">
                <ReceiptText className="w-6 h-6" />
              </div>
              <p className="text-[15px] font-medium text-slate-700 dark:text-slate-200 mb-5">
                No expenses yet. Add your first expense.
              </p>
              <button
                type="button"
                onClick={onAddExpense}
                className="h-11 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-sm"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} />
                <span>Add Expense</span>
              </button>
            </div>
          ) : (
            <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
              {recentTransactions.map((tx, idx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  currency={currency}
                  accountNames={accountNames}
                  onSelect={onSelectTransaction}
                  showDivider={idx < recentTransactions.length - 1}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
