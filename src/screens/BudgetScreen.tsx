import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURRENCY_MAP,
  getAllExpenseCategories,
  getTransactionCategoryMeta,
} from '../constants/categories';
import {
  calculateMonthTotal,
  formatCurrency,
  formatMonthYear,
  getCurrentMonthKey,
  getMonthKey,
} from '../lib/format';
import type {
  BudgetConfig,
  CategoryOverride,
  CurrencyCode,
  CustomCategory,
  Transaction,
} from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';
import { FloatingInput, FloatingSelect } from '../components/FloatingField';

interface BudgetScreenProps {
  budget: BudgetConfig;
  transactions: Transaction[];
  customCategories: CustomCategory[];
  categoryOverrides?: CategoryOverride[];
  currency: CurrencyCode;
  onUpdateBudget: (next: BudgetConfig) => void;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function BudgetScreen({
  budget,
  transactions,
  customCategories,
  categoryOverrides,
  currency,
  onUpdateBudget,
}: BudgetScreenProps) {
  const currencyMeta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;
  const currentMonthKey = getCurrentMonthKey();
  const [monthKey, setMonthKey] = useState(currentMonthKey);

  // Monthly budget modal
  const [monthlyModalOpen, setMonthlyModalOpen] = useState(false);
  const [monthlyInput, setMonthlyInput] = useState('');
  const [monthlyError, setMonthlyError] = useState<string | null>(null);

  // Category budget modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catIdInput, setCatIdInput] = useState<string>('food');
  const [catLimitInput, setCatLimitInput] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  const allExpenseCategories = useMemo(
    () => getAllExpenseCategories(customCategories, categoryOverrides),
    [customCategories, categoryOverrides],
  );

  const monthSpent = useMemo(
    () => calculateMonthTotal(transactions, monthKey),
    [transactions, monthKey],
  );

  const categorySpentMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === 'expense' && getMonthKey(tx.date) === monthKey && Number.isFinite(tx.amount)) {
        map.set(tx.category, (map.get(tx.category) ?? 0) + tx.amount);
      }
    }
    return map;
  }, [transactions, monthKey]);

  const categoryBudgets = useMemo(() => {
    const entries = Object.entries(budget.categoryLimits) as [string, number][];
    return entries
      .filter(([, limit]) => typeof limit === 'number' && limit > 0)
      .map(([id, limit]) => {
        const meta = getTransactionCategoryMeta(id);
        const spent = categorySpentMap.get(id) ?? 0;
        const ratio = limit > 0 ? (spent / limit) * 100 : 0;
        return { id, meta, limit, spent, remaining: limit - spent, ratio };
      })
      .sort((a, b) => b.ratio - a.ratio);
  }, [budget.categoryLimits, categorySpentMap]);

  const availableCategories = useMemo(
    () =>
      allExpenseCategories.filter(
        (cat) => editingCatId === cat.id || !budget.categoryLimits[cat.id],
      ),
    [allExpenseCategories, budget.categoryLimits, editingCatId],
  );

  const hasMonthlyLimit = budget.monthlyLimit > 0;
  const monthlyRatio = hasMonthlyLimit ? (monthSpent / budget.monthlyLimit) * 100 : 0;
  const monthlyRemaining = budget.monthlyLimit - monthSpent;
  const isOverMonthly = hasMonthlyLimit && monthSpent > budget.monthlyLimit;
  const isNearMonthly = hasMonthlyLimit && !isOverMonthly && monthlyRatio >= 80;

  const openMonthlyModal = () => {
    setMonthlyInput(budget.monthlyLimit > 0 ? String(budget.monthlyLimit) : '');
    setMonthlyError(null);
    setMonthlyModalOpen(true);
  };

  const handleSaveMonthly = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = monthlyInput.trim();
    if (!trimmed || Number(trimmed) === 0) {
      onUpdateBudget({ ...budget, monthlyLimit: 0 });
      setMonthlyModalOpen(false);
      return;
    }
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setMonthlyError('Enter a valid amount.');
      return;
    }
    onUpdateBudget({
      ...budget,
      monthlyLimit: Math.round(parsed * 100) / 100,
    });
    setMonthlyModalOpen(false);
  };

  const openAddCategoryModal = () => {
    const firstAvailable = allExpenseCategories.find((c) => !budget.categoryLimits[c.id]);
    if (!firstAvailable) return;
    setEditingCatId(null);
    setCatIdInput(firstAvailable.id);
    setCatLimitInput('');
    setCatError(null);
    setCatModalOpen(true);
  };

  const openEditCategoryModal = (id: string, limit: number) => {
    setEditingCatId(id);
    setCatIdInput(id);
    setCatLimitInput(String(limit));
    setCatError(null);
    setCatModalOpen(true);
  };

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(catLimitInput.trim());
    if (!catLimitInput.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setCatError('Enter a valid budget greater than zero.');
      return;
    }
    const nextLimits = { ...budget.categoryLimits };
    if (editingCatId && editingCatId !== catIdInput) {
      delete nextLimits[editingCatId];
    }
    nextLimits[catIdInput] = Math.round(parsed * 100) / 100;
    onUpdateBudget({ ...budget, categoryLimits: nextLimits });
    setCatModalOpen(false);
  };

  const handleDeleteCategory = (id: string) => {
    const nextLimits = { ...budget.categoryLimits };
    delete nextLimits[id];
    onUpdateBudget({ ...budget, categoryLimits: nextLimits });
  };

  return (
    <div className="animate-view-enter space-y-5 max-w-3xl">
      {/* Month Switcher */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-1 surface-card">
          <button
            type="button"
            onClick={() => setMonthKey((prev) => shiftMonthKey(prev, -1))}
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
            onClick={() => setMonthKey((prev) => shiftMonthKey(prev, 1))}
            aria-label="Next month"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {monthKey !== currentMonthKey && (
          <button
            type="button"
            onClick={() => setMonthKey(currentMonthKey)}
            className="h-9 px-3.5 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 text-xs font-semibold cursor-pointer hover:bg-teal-100/80 transition-colors whitespace-nowrap"
          >
            This Month
          </button>
        )}
      </div>

      {/* Monthly Budget Hero Card */}
      <section
        className={`relative overflow-hidden rounded-[28px] p-6 sm:p-7 text-white ${
          isOverMonthly
            ? 'bg-gradient-to-br from-rose-600 via-rose-600 to-rose-700 shadow-[0_18px_36px_-18px_rgba(225,29,72,0.55)]'
            : 'hero-card'
        }`}
      >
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

        <div className="relative z-10 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-white/80 uppercase mb-1.5">
                Monthly Budget
              </p>
              <p className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] tabular-nums leading-tight">
                {formatCurrency(monthSpent, currency)}
              </p>
              <p className="text-xs text-white/80 mt-1.5 tabular-nums">
                {hasMonthlyLimit
                  ? `of ${formatCurrency(budget.monthlyLimit, currency)} limit`
                  : 'Spent this month · No limit set'}
              </p>
            </div>

            <button
              type="button"
              onClick={openMonthlyModal}
              className="h-9 px-3.5 rounded-xl bg-white/18 hover:bg-white/28 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-sm border border-white/15 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{hasMonthlyLimit ? 'Edit' : 'Set Limit'}</span>
            </button>
          </div>

          {hasMonthlyLimit && (
            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full bg-black/20 overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, monthlyRatio))}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverMonthly
                      ? 'bg-white'
                      : isNearMonthly
                        ? 'bg-amber-300'
                        : 'bg-emerald-300'
                  }`}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-medium text-white/90 tabular-nums">
                <span>
                  {isOverMonthly
                    ? `Over by ${formatCurrency(Math.abs(monthlyRemaining), currency)}`
                    : `${formatCurrency(monthlyRemaining, currency)} left`}
                </span>
                <span>{Math.round(monthlyRatio)}% used</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Category Budgets */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
            Category Budgets
          </h2>
          {availableCategories.length > 0 && (
            <button
              type="button"
              onClick={openAddCategoryModal}
              className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
              <span>Add</span>
            </button>
          )}
        </div>

        {categoryBudgets.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-6 text-center surface-card">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No category budgets set yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Set monthly limits for Food, Fuel, Recharge, or Bills to track spending.
            </p>
          </div>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
            {categoryBudgets.map((item, idx) => {
              const isOver = item.spent > item.limit;
              const isNear = !isOver && item.ratio >= 80;
              const barColor = isOver
                ? 'bg-rose-500'
                : isNear
                  ? 'bg-amber-500'
                  : 'bg-teal-600 dark:bg-teal-400';

              return (
                <div key={item.id}>
                  <div className="px-4 sm:px-5 py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryBadge emoji={item.meta.emoji} iconBg={item.meta.iconBg} size="md" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {item.meta.label}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                            {formatCurrency(item.spent, currency)} of{' '}
                            {formatCurrency(item.limit, currency)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCategoryModal(item.id, item.limit)}
                          aria-label={`Edit ${item.meta.label} budget`}
                          className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(item.id)}
                          aria-label={`Delete ${item.meta.label} budget`}
                          className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.max(0, item.ratio))}%` }}
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-medium tabular-nums">
                      <span
                        className={
                          isOver
                            ? 'text-rose-600 dark:text-rose-400'
                            : isNear
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }
                      >
                        {isOver
                          ? `Over by ${formatCurrency(Math.abs(item.remaining), currency)}`
                          : `${formatCurrency(item.remaining, currency)} left`}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500">
                        {Math.round(item.ratio)}%
                      </span>
                    </div>
                  </div>
                  {idx < categoryBudgets.length - 1 && (
                    <div className="h-px bg-slate-100 dark:bg-slate-800/75 mx-4 sm:mx-5" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Monthly Budget Modal */}
      {monthlyModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Set monthly budget"
        >
          <button
            type="button"
            onClick={() => setMonthlyModalOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in cursor-pointer"
            aria-label="Close dialog"
          />
          <div className="relative z-10 w-full sm:max-w-sm bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up pb-safe">
            <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Monthly Budget
              </h2>
              <button
                type="button"
                onClick={() => setMonthlyModalOpen(false)}
                className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMonthly} noValidate className="space-y-4">
              <div className="pt-1">
                <FloatingInput
                  id="monthly-budget-input"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  label="Monthly Limit"
                  prefix={currencyMeta.symbol}
                  value={monthlyInput}
                  error={Boolean(monthlyError)}
                  inputClassName="text-base font-bold tabular-nums"
                  onChange={(e) => {
                    setMonthlyInput(e.target.value);
                    if (monthlyError) setMonthlyError(null);
                  }}
                />
                <p className="mt-1.5 px-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Enter 0 to clear the monthly limit
                </p>
              </div>

              {monthlyError && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{monthlyError}</span>
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setMonthlyModalOpen(false)}
                  className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Budget Modal */}
      {catModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Category budget"
        >
          <button
            type="button"
            onClick={() => setCatModalOpen(false)}
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in cursor-pointer"
            aria-label="Close dialog"
          />
          <div className="relative z-10 w-full sm:max-w-sm bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up pb-safe">
            <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {editingCatId ? 'Edit Category Budget' : 'Add Category Budget'}
              </h2>
              <button
                type="button"
                onClick={() => setCatModalOpen(false)}
                className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} noValidate className="space-y-4">
              <div className="pt-1">
                <FloatingSelect
                  id="cat-budget-select"
                  label="Category"
                  value={catIdInput}
                  onChange={(e) => setCatIdInput(e.target.value)}
                >
                  {availableCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.emoji} {cat.label}
                    </option>
                  ))}
                </FloatingSelect>
              </div>

              <div className="pt-1">
                <FloatingInput
                  id="cat-budget-limit"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  label="Monthly Limit"
                  prefix={currencyMeta.symbol}
                  value={catLimitInput}
                  error={Boolean(catError)}
                  inputClassName="font-bold tabular-nums"
                  onChange={(e) => {
                    setCatLimitInput(e.target.value);
                    if (catError) setCatError(null);
                  }}
                />
              </div>

              {catError && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{catError}</span>
                </p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
