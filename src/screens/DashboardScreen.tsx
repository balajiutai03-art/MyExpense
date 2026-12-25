import { getTransactionCategoryMeta } from '../constants/categories';
import {
  calculateMonthTotal,
  formatCurrency,
  formatDisplayDate,
  formatMonthYear,
  getCurrentMonthKey,
} from '../lib/format';
import type { CurrencyCode, Transaction } from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';

interface DashboardScreenProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  onSelectTransaction: (transaction: Transaction) => void;
}

export function DashboardScreen({
  transactions,
  currency,
  onSelectTransaction,
}: DashboardScreenProps) {
  const expenseTransactions = transactions.filter((tx) => tx.type === 'expense');
  const currentMonthKey = getCurrentMonthKey();
  const monthTotal = calculateMonthTotal(expenseTransactions, currentMonthKey);
  const totalCount = expenseTransactions.length;

  let highestTransaction: Transaction | null = null;
  for (const tx of expenseTransactions) {
    if (!highestTransaction || tx.amount > highestTransaction.amount) {
      highestTransaction = tx;
    }
  }

  const highestCategory = highestTransaction
    ? getTransactionCategoryMeta(highestTransaction.category)
    : null;

  return (
    <div className="animate-view-enter space-y-5 max-w-3xl">
      <section className="rounded-3xl bg-teal-700 dark:bg-teal-800 text-white p-6 sm:p-7 shadow-[0_14px_34px_-16px_rgba(15,118,110,0.45)] dark:shadow-[0_14px_36px_-16px_rgba(0,0,0,0.5)]">
        <p className="text-xs font-semibold tracking-wider text-teal-100/90 uppercase mb-2">
          This Month&apos;s Total Expense
        </p>
        <p className="font-display text-4xl font-bold tracking-tight tabular-nums leading-none mb-2.5">
          {formatCurrency(monthTotal, currency)}
        </p>
        <p className="text-sm text-teal-100/90 font-medium">
          {formatMonthYear(currentMonthKey)}
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 p-6 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
          <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-3">
            Total Number of Transactions
          </p>
          <p className="font-display text-4xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
            {totalCount}
          </p>
        </section>

        <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 p-6 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
          <p className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 mb-3">
            Highest Expense Transaction
          </p>

          {highestTransaction && highestCategory ? (
            <button
              type="button"
              onClick={() => onSelectTransaction(highestTransaction)}
              className="w-full text-left group cursor-pointer"
            >
              <p className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums mb-3">
                {formatCurrency(highestTransaction.amount, currency)}
              </p>
              <div className="flex items-center gap-3">
                <CategoryBadge
                  emoji={highestCategory.emoji}
                  iconBg={highestCategory.iconBg}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                    {highestTransaction.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {highestCategory.label} · {formatDisplayDate(highestTransaction.date)}
                  </p>
                </div>
              </div>
            </button>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 pt-1">
              No transactions recorded yet.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
