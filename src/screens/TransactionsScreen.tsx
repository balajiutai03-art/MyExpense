import { useEffect, useMemo, useState } from 'react';
import { Search, X, ReceiptText, Plus } from 'lucide-react';
import {
  getAllExpenseCategories,
  getAllIncomeCategories,
  LENDING_CATEGORY_META,
} from '../constants/categories';
import {
  formatMonthYear,
  getAvailableMonthKeys,
  getMonthKey,
} from '../lib/format';
import type {
  Account,
  CategoryOverride,
  CurrencyCode,
  CustomCategory,
  Transaction,
  TransactionCategoryId,
  TransactionType,
} from '../types/expense';
import { TransactionRow } from '../components/TransactionRow';
import { FloatingInput } from '../components/FloatingField';

interface TransactionsScreenProps {
  accounts: Account[];
  transactions: Transaction[];
  customCategories: CustomCategory[];
  categoryOverrides?: CategoryOverride[];
  currency: CurrencyCode;
  initialAccountFilter?: string;
  onConsumeInitialAccountFilter?: () => void;
  onSelectTransaction: (transaction: Transaction) => void;
  onAddExpense: () => void;
}

export function TransactionsScreen({
  accounts,
  transactions,
  customCategories,
  categoryOverrides,
  currency,
  initialAccountFilter,
  onConsumeInitialAccountFilter,
  onSelectTransaction,
  onAddExpense,
}: TransactionsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<TransactionType | 'all'>('all');
  const [selectedAccount, setSelectedAccount] = useState<string>(
    initialAccountFilter || 'all',
  );
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<TransactionCategoryId | 'all'>('all');

  useEffect(() => {
    if (initialAccountFilter) {
      setSelectedAccount(initialAccountFilter);
      onConsumeInitialAccountFilter?.();
    }
  }, [initialAccountFilter, onConsumeInitialAccountFilter]);

  const monthOptions = useMemo(
    () => getAvailableMonthKeys(transactions),
    [transactions],
  );

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts],
  );

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (selectedType !== 'all' && tx.type !== selectedType) {
        return false;
      }
      if (selectedAccount !== 'all') {
        const matchesSource = tx.accountId === selectedAccount;
        const matchesDest = tx.type === 'transfer' && tx.toAccountId === selectedAccount;
        if (!matchesSource && !matchesDest) return false;
      }
      if (selectedMonth !== 'all' && getMonthKey(tx.date) !== selectedMonth) {
        return false;
      }
      if (selectedCategory !== 'all' && tx.category !== selectedCategory) {
        return false;
      }
      if (query && !tx.title.toLowerCase().includes(query)) {
        return false;
      }
      return true;
    });
  }, [transactions, searchQuery, selectedType, selectedAccount, selectedMonth, selectedCategory]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedType !== 'all' ||
    selectedAccount !== 'all' ||
    selectedMonth !== 'all' ||
    selectedCategory !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedType('all');
    setSelectedAccount('all');
    setSelectedMonth('all');
    setSelectedCategory('all');
  };

  return (
    <div className="animate-view-enter space-y-4">
      <div className="hidden lg:block">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Transactions
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Search and filter your expenses, income, transfers, and lending entries.
        </p>
      </div>

      {/* Type Segmented Filter */}
      <div
        role="tablist"
        aria-label="Filter by transaction type"
        className="grid grid-cols-5 gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-[#11151B] border border-slate-200/50 dark:border-slate-800/70"
      >
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'expense', label: 'Expense' },
            { id: 'income', label: 'Income' },
            { id: 'transfer', label: 'Transfer' },
            { id: 'lending', label: 'Lending' },
          ] as { id: TransactionType | 'all'; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selectedType === tab.id}
            onClick={() => {
              setSelectedType(tab.id);
              setSelectedCategory('all');
            }}
            className={`h-9 rounded-xl text-[11px] sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap px-1 ${
              selectedType === tab.id
                ? 'bg-white dark:bg-[#1E242E] text-teal-700 dark:text-teal-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="pt-1">
          <FloatingInput
            id="transactions-search"
            type="search"
            label="Search transactions"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search transactions by title"
            leftIcon={<Search className="w-[18px] h-[18px]" />}
            labelBgClass="bg-[linear-gradient(to_bottom,#F7F8FA_50%,#FFFFFF_50%)] dark:bg-[linear-gradient(to_bottom,#0B0E14_50%,#14181F_50%)]"
            surfaceClass="bg-white dark:bg-[#14181F] surface-card"
            rightAction={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={selectedAccount}
            onChange={(e) => setSelectedAccount(e.target.value)}
            aria-label="Filter by account"
            className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer surface-card"
          >
            <option value="all">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter by month"
            className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer surface-card"
          >
            <option value="all">All Months</option>
            {monthOptions.map((key) => (
              <option key={key} value={key}>
                {formatMonthYear(key)}
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as TransactionCategoryId | 'all')}
            aria-label="Filter by category"
            disabled={selectedType === 'transfer' || selectedType === 'lending'}
            className="h-11 px-3.5 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 text-sm font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer surface-card disabled:opacity-50"
          >
            <option value="all">
              {selectedType === 'lending' ? '🤝 Lending' : 'All Categories'}
            </option>
            {(selectedType === 'income'
              ? getAllIncomeCategories(customCategories, categoryOverrides, true)
              : selectedType === 'expense'
                ? getAllExpenseCategories(customCategories, categoryOverrides, true)
                : selectedType === 'lending'
                  ? []
                  : [
                      LENDING_CATEGORY_META,
                      ...getAllExpenseCategories(customCategories, categoryOverrides, true),
                      ...getAllIncomeCategories(customCategories, categoryOverrides, true),
                    ]
            ).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.emoji} {cat.label}
              </option>
            ))}
          </select>
        </div>

        {/* Quiet inline count & reset */}
        {transactions.length > 0 && (
          <div className="flex items-center justify-between px-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              {filteredTransactions.length}{' '}
              {filteredTransactions.length === 1 ? 'transaction' : 'transactions'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Transaction List */}
      {transactions.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-14 text-center surface-card">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-4">
            <ReceiptText className="w-6 h-6" />
          </div>
          <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200 mb-1.5">
            No transactions yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Your expenses, income, and transfers will appear here.
          </p>
          <button
            type="button"
            onClick={onAddExpense}
            className="h-11 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Add Transaction</span>
          </button>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-12 text-center surface-card">
          <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200 mb-1.5">
            No matching transactions
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            Try changing your search text or filter selection.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
          {filteredTransactions.map((tx, idx) => (
            <TransactionRow
              key={tx.id}
              transaction={tx}
              currency={currency}
              accountNames={accountNames}
              onSelect={onSelectTransaction}
              showDivider={idx < filteredTransactions.length - 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
