import { getTransactionCategoryMeta } from '../constants/categories';
import { formatCurrency, formatDisplayDate } from '../lib/format';
import type { CurrencyCode, Transaction } from '../types/expense';
import { CategoryBadge } from './CategoryBadge';

interface TransactionRowProps {
  transaction: Transaction;
  currency: CurrencyCode;
  accountNames: Map<string, string>;
  onSelect: (transaction: Transaction) => void;
  showDivider?: boolean;
}

export function TransactionRow({
  transaction,
  currency,
  accountNames,
  onSelect,
  showDivider = false,
}: TransactionRowProps) {
  const category = getTransactionCategoryMeta(transaction.category);
  const fromAccountName = accountNames.get(transaction.accountId) ?? 'Account';
  const toAccountName = transaction.toAccountId
    ? accountNames.get(transaction.toAccountId) ?? 'Account'
    : 'Account';

  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';
  const isLending = transaction.type === 'lending';
  const isBorrowed = isLending && transaction.lendingDirection === 'borrowed';

  const subtitle = isTransfer
    ? `${fromAccountName} → ${toAccountName} · ${formatDisplayDate(transaction.date)}`
    : isLending
      ? `${category.label} · ${isBorrowed ? 'Borrowed' : 'Lent'} · ${fromAccountName} · ${formatDisplayDate(transaction.date)}`
      : `${category.label} · ${fromAccountName} · ${formatDisplayDate(transaction.date)}`;

  const formattedAmount = formatCurrency(transaction.amount, currency);
  const amountDisplay = isIncome || isBorrowed
    ? `+${formattedAmount}`
    : isTransfer
      ? formattedAmount
      : `−${formattedAmount}`;

  const amountColor = isIncome
    ? 'text-emerald-600 dark:text-emerald-400'
    : isTransfer
      ? 'text-sky-600 dark:text-sky-400'
      : isLending
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-900 dark:text-white';

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => onSelect(transaction)}
        className="w-full min-h-[70px] px-4 sm:px-5 py-3.5 flex items-center gap-3.5 text-left hover:bg-slate-50/90 dark:hover:bg-white/[0.03] active:bg-slate-100/80 dark:active:bg-white/[0.06] transition-colors cursor-pointer group"
      >
        <CategoryBadge
          emoji={category.emoji}
          iconBg={category.iconBg}
          size="lg"
          className="group-active:scale-95"
        />

        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate leading-snug tracking-[-0.01em]">
            {transaction.title}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            {subtitle}
          </div>
        </div>

        <div className="pl-2 text-right shrink-0">
          <div className={`text-[15px] font-bold tabular-nums tracking-[-0.01em] ${amountColor}`}>
            {amountDisplay}
          </div>
        </div>
      </button>
      {showDivider && (
        <div className="h-px bg-slate-100 dark:bg-slate-800/75 ml-[72px] mr-4 sm:mr-5" />
      )}
    </div>
  );
}
