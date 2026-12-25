import { X, Pencil, Trash2, Calendar, Tag, StickyNote, Clock, Wallet, ArrowLeftRight } from 'lucide-react';
import { getTransactionCategoryMeta } from '../constants/categories';
import { formatCurrency, formatFullDate, formatTimestamp } from '../lib/format';
import type { CurrencyCode, Transaction } from '../types/expense';
import { CategoryBadge } from './CategoryBadge';

interface TransactionDetailSheetProps {
  transaction: Transaction | null;
  currency: CurrencyCode;
  accountNames: Map<string, string>;
  onClose: () => void;
  onEdit: (transaction: Transaction) => void;
  onRequestDelete: (transaction: Transaction) => void;
}

export function TransactionDetailSheet({
  transaction,
  currency,
  accountNames,
  onClose,
  onEdit,
  onRequestDelete,
}: TransactionDetailSheetProps) {
  if (!transaction) return null;

  const category = getTransactionCategoryMeta(transaction.category);
  const isIncome = transaction.type === 'income';
  const isTransfer = transaction.type === 'transfer';
  const isLending = transaction.type === 'lending';
  const isBorrowed = isLending && transaction.lendingDirection === 'borrowed';

  const fromName = accountNames.get(transaction.accountId) ?? 'Account';
  const toName = transaction.toAccountId
    ? accountNames.get(transaction.toAccountId) ?? 'Account'
    : 'Account';

  const typeLabel = isIncome
    ? 'Income'
    : isTransfer
      ? 'Transfer'
      : isLending
        ? isBorrowed
          ? 'Borrowed'
          : 'Lent'
        : 'Expense';
  const amountColor = isIncome
    ? 'text-emerald-600 dark:text-emerald-400'
    : isTransfer
      ? 'text-sky-600 dark:text-sky-400'
      : isLending
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-900 dark:text-white';
  const amountPrefix = isIncome || isBorrowed ? '+' : isTransfer ? '' : '−';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${typeLabel} details`}
    >
      <button
        type="button"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] animate-fade-in cursor-pointer"
        aria-label="Close details"
      />

      <div className="relative z-10 w-full sm:max-w-md bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl animate-sheet-up pb-safe">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mt-3 sm:hidden" />

        <div className="px-6 pt-5 pb-4 flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3.5 min-w-0">
            <CategoryBadge emoji={category.emoji} iconBg={category.iconBg} size="xl" />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                {transaction.title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{typeLabel} Details</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] -mr-2 -mt-1 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
              Amount
            </div>
            <div className={`font-display text-3xl font-bold tabular-nums ${amountColor}`}>
              {amountPrefix}
              {formatCurrency(transaction.amount, currency)}
            </div>
          </div>

          <div className="space-y-3.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {isTransfer ? (
              <div className="flex items-center gap-3 text-sm">
                <ArrowLeftRight className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="text-slate-500 dark:text-slate-400 w-20 shrink-0">Transfer</span>
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {fromName} → {toName}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 text-sm">
                  <Wallet className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-500 dark:text-slate-400 w-20 shrink-0">
                    {isIncome || isBorrowed ? 'To' : 'From'}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {fromName}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-sm">
                  <Tag className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="text-slate-500 dark:text-slate-400 w-20 shrink-0">
                    {isIncome ? 'Source' : 'Category'}
                  </span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {isLending
                      ? `${category.label} · ${isBorrowed ? 'Borrowed (To Pay)' : 'Lent (To Receive)'}`
                      : category.label}
                  </span>
                </div>
              </>
            )}

            <div className="flex items-center gap-3 text-sm">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-slate-500 dark:text-slate-400 w-20 shrink-0">Date</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {formatFullDate(transaction.date)}
              </span>
            </div>

            {transaction.note && (
              <div className="flex items-start gap-3 text-sm">
                <StickyNote className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span className="text-slate-500 dark:text-slate-400 w-20 shrink-0">Note</span>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed break-words flex-1">
                  {transaction.note}
                </p>
              </div>
            )}

            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>Saved {formatTimestamp(transaction.updatedAt)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onEdit(transaction)}
              className="h-12 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Pencil className="w-4 h-4" />
              <span>Edit</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestDelete(transaction)}
              className="h-12 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
