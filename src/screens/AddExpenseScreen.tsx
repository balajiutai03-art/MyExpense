import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, ArrowUpDown, Check, Plus, X } from 'lucide-react';
import {
  ACCOUNT_COLORS,
  ACCOUNT_COLOR_MAP,
  ACCOUNT_EMOJI_OPTIONS,
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_MAP,
  CURRENCY_MAP,
  CUSTOM_CATEGORY_COLORS,
  CUSTOM_CATEGORY_COLOR_MAP,
  CUSTOM_CATEGORY_EMOJI_MAP,
  CUSTOM_CATEGORY_ICONS,
  getAllExpenseCategories,
  getAllIncomeCategories,
  LENDING_CATEGORY_META,
} from '../constants/categories';
import { CategoryBadge } from '../components/CategoryBadge';
import {
  calculateAccountBalances,
  formatCurrency,
  getTodayISO,
  isValidDateString,
} from '../lib/format';
import { triggerHaptic } from '../lib/haptics';
import type {
  Account,
  AccountType,
  CategoryOverride,
  CurrencyCode,
  CustomCategory,
  Transaction,
  TransactionCategoryId,
  TransactionInput,
  TransactionType,
  UdhaarDirection,
} from '../types/expense';
import {
  FloatingInput,
  FloatingSelect,
  FloatingTextarea,
  type FloatingAccent,
} from '../components/FloatingField';

interface AddExpenseScreenProps {
  accounts: Account[];
  mainAccountId: string;
  transactions: Transaction[];
  customCategories: CustomCategory[];
  categoryOverrides?: CategoryOverride[];
  currency: CurrencyCode;
  showAmountSuggestions?: boolean;
  initialType?: TransactionType;
  initialDate?: string;
  editingTransaction?: Transaction | null;
  draftInput?: TransactionInput | null;
  onSave: (input: TransactionInput, editingId?: string, trackInLendingLedger?: boolean) => void;
  onCancel: () => void;
  onManageAccounts: () => void;
  onManageCategories?: () => void;
  onQuickCreateAccount: (input: {
    name: string;
    type: AccountType;
    color?: string;
    emoji?: string;
    openingBalance: number;
  }) => { account?: Account; error?: string };
  onCreateCustomCategory: (input: {
    kind: 'expense' | 'income';
    label: string;
    icon: string;
    color: string;
  }) => { category?: CustomCategory; error?: string };
}

interface FormErrors {
  amount?: string;
  title?: string;
  category?: string;
  accountId?: string;
  toAccountId?: string;
  date?: string;
}

const TYPE_TABS: { id: TransactionType; label: string }[] = [
  { id: 'expense', label: 'Expense' },
  { id: 'income', label: 'Income' },
  { id: 'transfer', label: 'Transfer' },
  { id: 'lending', label: 'Lending' },
];

export function AddExpenseScreen({
  accounts,
  mainAccountId,
  transactions,
  customCategories,
  categoryOverrides,
  currency,
  showAmountSuggestions = false,
  initialType = 'expense',
  initialDate,
  editingTransaction,
  draftInput,
  onSave,
  onCancel,
  onManageAccounts,
  onManageCategories,
  onQuickCreateAccount,
  onCreateCustomCategory,
}: AddExpenseScreenProps) {
  const isEditing = Boolean(editingTransaction);
  const prefill = editingTransaction ?? draftInput ?? null;
  const currencyMeta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;

  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );

  const [type, setType] = useState<TransactionType>(
    prefill?.type ?? initialType,
  );
  const [amount, setAmount] = useState(
    prefill ? String(prefill.amount) : '',
  );
  const [title, setTitle] = useState(prefill?.title ?? '');
  const defaultAccountId =
    accounts.find((acc) => acc.id === mainAccountId)?.id ?? accounts[0]?.id ?? '';
  const [accountId, setAccountId] = useState(
    prefill?.accountId ?? defaultAccountId,
  );
  const [toAccountId, setToAccountId] = useState(() => {
    if (prefill?.toAccountId) return prefill.toAccountId;
    const second = accounts.find(
      (acc) => acc.id !== (prefill?.accountId ?? defaultAccountId),
    );
    return second?.id ?? '';
  });
  const [category, setCategory] = useState<TransactionCategoryId | ''>(
    prefill?.category ??
      (initialType === 'transfer' ? 'transfer' : initialType === 'lending' ? 'lending' : ''),
  );
  const [lendingDirection, setLendingDirection] = useState<UdhaarDirection>(
    prefill?.lendingDirection ?? 'lent',
  );
  const [trackInLedger, setTrackInLedger] = useState<boolean>(!isEditing);
  const [date, setDate] = useState(prefill?.date ?? initialDate ?? getTodayISO());
  const [note, setNote] = useState(prefill?.note ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [amountFocused, setAmountFocused] = useState(false);
  const [amountBumpKey, setAmountBumpKey] = useState(0);

  const handleQuickAddAmount = (delta: number) => {
    const current = Number(amount.trim());
    const base = Number.isFinite(current) && current > 0 ? current : 0;
    const next = Math.round((base + delta) * 100) / 100;
    setAmount(String(next));
    setAmountBumpKey((k) => k + 1);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  // Quick-create payment method modal state
  const [quickCreateTarget, setQuickCreateTarget] = useState<'source' | 'destination' | null>(null);
  const [newAccName, setNewAccName] = useState('');
  const [newAccType, setNewAccType] = useState<AccountType>('upi');
  const [newAccColor, setNewAccColor] = useState(ACCOUNT_TYPE_MAP.upi.defaultColor);
  const [newAccEmoji, setNewAccEmoji] = useState(ACCOUNT_TYPE_MAP.upi.emoji);
  const [newAccOpening, setNewAccOpening] = useState('');
  const [newAccError, setNewAccError] = useState<string | null>(null);

  const openQuickCreate = (target: 'source' | 'destination') => {
    setQuickCreateTarget(target);
    setNewAccName('');
    setNewAccType('upi');
    setNewAccColor(ACCOUNT_TYPE_MAP.upi.defaultColor);
    setNewAccEmoji(ACCOUNT_TYPE_MAP.upi.emoji);
    setNewAccOpening('');
    setNewAccError(null);
  };

  const handleQuickCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedBal = newAccOpening.trim() ? Number(newAccOpening.trim()) : 0;
    if (!Number.isFinite(parsedBal)) {
      setNewAccError('Enter a valid opening balance.');
      return;
    }
    const result = onQuickCreateAccount({
      name: newAccName,
      type: newAccType,
      color: newAccColor,
      emoji: newAccEmoji,
      openingBalance: Math.round(parsedBal * 100) / 100,
    });
    if (result.error || !result.account) {
      setNewAccError(result.error ?? 'Could not create account.');
      return;
    }
    if (quickCreateTarget === 'destination') {
      setToAccountId(result.account.id);
      setErrors((prev) => ({ ...prev, toAccountId: undefined }));
    } else {
      setAccountId(result.account.id);
      setErrors((prev) => ({ ...prev, accountId: undefined }));
    }
    setQuickCreateTarget(null);
  };

  // Custom category modal state (opened from "Other" / "Other Income")
  const [customCatModalKind, setCustomCatModalKind] = useState<'expense' | 'income' | null>(null);
  const [customCatName, setCustomCatName] = useState('');
  const [customCatIcon, setCustomCatIcon] = useState('tag');
  const [customCatColor, setCustomCatColor] = useState('teal');
  const [customCatError, setCustomCatError] = useState<string | null>(null);

  useEffect(() => {
    if (!quickCreateTarget && !customCatModalKind) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (customCatModalKind) setCustomCatModalKind(null);
        else if (quickCreateTarget) setQuickCreateTarget(null);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [quickCreateTarget, customCatModalKind]);

  const openCustomCatModal = (kind: 'expense' | 'income') => {
    setCustomCatModalKind(kind);
    setCustomCatName('');
    setCustomCatIcon(kind === 'income' ? 'wallet' : 'tag');
    setCustomCatColor(kind === 'income' ? 'emerald' : 'teal');
    setCustomCatError(null);
  };

  const handleUsePlainOther = () => {
    const plainId: TransactionCategoryId =
      customCatModalKind === 'income' ? 'other_income' : 'other';
    setCategory(plainId);
    if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
    setCustomCatModalKind(null);
  };

  const handleCustomCatSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customCatModalKind) return;
    const result = onCreateCustomCategory({
      kind: customCatModalKind,
      label: customCatName,
      icon: customCatIcon,
      color: customCatColor,
    });
    if (result.error || !result.category) {
      setCustomCatError(result.error ?? 'Could not create category.');
      return;
    }
    setCategory(result.category.id);
    if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
    setCustomCatModalKind(null);
  };

  const expenseCategoryOptions = useMemo(
    () => getAllExpenseCategories(customCategories, categoryOverrides),
    [customCategories, categoryOverrides],
  );
  const incomeCategoryOptions = useMemo(
    () => getAllIncomeCategories(customCategories, categoryOverrides),
    [customCategories, categoryOverrides],
  );

  const switchType = (nextType: TransactionType) => {
    if (nextType === type) return;
    triggerHaptic('switch');
    setType(nextType);
    setErrors({});
    if (nextType === 'transfer') {
      setCategory('transfer');
      if (!toAccountId || toAccountId === accountId) {
        const other = accounts.find((acc) => acc.id !== accountId);
        setToAccountId(other?.id ?? '');
      }
    } else if (nextType === 'lending') {
      setCategory('lending');
    } else if (nextType === 'expense') {
      const validExpense = expenseCategoryOptions.some((c) => c.id === category);
      if (!validExpense) setCategory('');
    } else if (nextType === 'income') {
      const validIncome = incomeCategoryOptions.some((c) => c.id === category);
      if (!validIncome) setCategory('');
    }
  };

  const handleSwapAccounts = () => {
    if (!accountId || !toAccountId) return;
    triggerHaptic('switch');
    setAccountId(toAccountId);
    setToAccountId(accountId);
    setErrors((prev) => ({ ...prev, toAccountId: undefined }));
  };

  const parsedAmount = Number(amount.trim());
  const hasValidAmount = Boolean(amount.trim()) && Number.isFinite(parsedAmount) && parsedAmount > 0;
  const fromAccount = accounts.find((a) => a.id === accountId);
  const toAccount = accounts.find((a) => a.id === toAccountId);
  const fromBalance = balances.get(accountId) ?? 0;
  const toBalance = balances.get(toAccountId) ?? 0;

  const validateAndSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};

    if (!hasValidAmount) {
      nextErrors.amount = 'Enter a valid amount greater than zero.';
    }

    if (type !== 'transfer' && !title.trim()) {
      nextErrors.title =
        type === 'income'
          ? 'Income title cannot be empty.'
          : type === 'lending'
            ? 'Enter person name or title.'
            : 'Expense title cannot be empty.';
    }

    if (!accountId) {
      nextErrors.accountId = 'Please select an account.';
    }

    if (type === 'transfer') {
      if (accounts.length < 2) {
        nextErrors.toAccountId = 'Create at least two bank or wallet accounts to transfer money.';
      } else if (!toAccountId) {
        nextErrors.toAccountId = 'Please select the destination account.';
      } else if (toAccountId === accountId) {
        nextErrors.toAccountId = 'From and To accounts must be different.';
      }
    } else if (type !== 'lending' && (!category || category === 'transfer' || category === 'lending')) {
      nextErrors.category =
        type === 'income' ? 'Please select an income source.' : 'Please select a category.';
    }

    if (!isValidDateString(date)) {
      nextErrors.date = 'Please choose a valid date.';
    }

    if (Object.keys(nextErrors).length > 0) {
      triggerHaptic('error');
      setErrors(nextErrors);
      return;
    }

    const finalTitle =
      type === 'transfer' && !title.trim()
        ? `Transfer to ${toAccount?.name ?? 'Account'}`
        : title.trim();

    onSave(
      {
        type,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        lendingDirection: type === 'lending' ? lendingDirection : undefined,
        amount: Math.round(parsedAmount * 100) / 100,
        title: finalTitle,
        category:
          type === 'transfer'
            ? 'transfer'
            : type === 'lending'
              ? 'lending'
              : (category as TransactionCategoryId),
        date,
        note: note.trim() || undefined,
      },
      editingTransaction?.id,
      type === 'lending' && !isEditing ? trackInLedger : undefined,
    );
  };

  const categoryOptions = type === 'income' ? incomeCategoryOptions : expenseCategoryOptions;
  const saveLabel = isEditing
    ? 'Update'
    : type === 'income'
      ? 'Save Income'
      : type === 'transfer'
        ? 'Transfer Money'
        : type === 'lending'
          ? lendingDirection === 'lent'
            ? 'Save Lent Entry'
            : 'Save Borrowed Entry'
          : 'Save Expense';

  const activeTabClass = (tabId: TransactionType) => {
    if (type !== tabId) {
      return 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200';
    }
    if (tabId === 'income') {
      return 'bg-white dark:bg-[#1E242E] text-emerald-600 dark:text-emerald-400 shadow-xs';
    }
    if (tabId === 'transfer') {
      return 'bg-white dark:bg-[#1E242E] text-sky-600 dark:text-sky-400 shadow-xs';
    }
    if (tabId === 'lending') {
      return 'bg-white dark:bg-[#1E242E] text-amber-600 dark:text-amber-400 shadow-xs';
    }
    return 'bg-white dark:bg-[#1E242E] text-teal-700 dark:text-teal-400 shadow-xs';
  };

  const fieldAccent: FloatingAccent =
    type === 'income' ? 'emerald' : type === 'transfer' ? 'sky' : 'teal';

  const primaryButtonClass =
    type === 'income'
      ? 'bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'
      : type === 'transfer'
        ? 'bg-sky-600 hover:bg-sky-700 dark:bg-sky-600 dark:hover:bg-sky-500'
        : type === 'lending'
          ? 'bg-amber-600 hover:bg-amber-700 dark:bg-amber-600 dark:hover:bg-amber-500'
          : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500';

  return (
    <div className="animate-view-enter max-w-2xl">
      <form
        onSubmit={validateAndSubmit}
        noValidate
        className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-7 surface-card space-y-5"
      >
        {/* Segmented Type Tabs: Expense | Income | Transfer | Lending */}
        <div
          role="tablist"
          aria-label="Transaction type"
          className="grid grid-cols-4 gap-1 p-1.5 rounded-2xl bg-slate-100 dark:bg-[#0E1218] border border-slate-200/50 dark:border-slate-800/70"
        >
          {TYPE_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              data-haptic="none"
              aria-selected={type === tab.id}
              onClick={() => switchType(tab.id)}
              className={`h-10 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap px-1 ${activeTabClass(tab.id)}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Lending Direction Toggle */}
        {type === 'lending' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('switch');
                setLendingDirection('lent');
              }}
              className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                lendingDirection === 'lent'
                  ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-600 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-[#1B222D] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              I Lent (Money Out)
            </button>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('switch');
                setLendingDirection('borrowed');
              }}
              className={`min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                lendingDirection === 'borrowed'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-[#1B222D] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              I Borrowed (Money In)
            </button>
          </div>
        )}

        {/* GPay-style Animated Hero Amount Input */}
        <div className="pt-1 pb-1">
          <label
            htmlFor="expense-amount"
            className="block text-center text-xs font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400 mb-3"
          >
            Enter Amount
          </label>

          <div
            className={`relative rounded-3xl px-4 py-6 border transition-all cursor-text ${
              errors.amount
                ? 'bg-rose-50/60 dark:bg-rose-500/8 border-rose-400 dark:border-rose-500'
                : amountFocused
                  ? type === 'income'
                    ? 'bg-emerald-50/45 dark:bg-emerald-500/8 border-emerald-500/70 ring-4 ring-emerald-500/12'
                    : type === 'transfer'
                      ? 'bg-sky-50/45 dark:bg-sky-500/8 border-sky-500/70 ring-4 ring-sky-500/12'
                      : type === 'lending'
                        ? 'bg-amber-50/45 dark:bg-amber-500/8 border-amber-500/70 ring-4 ring-amber-500/12'
                        : 'bg-teal-50/45 dark:bg-teal-500/8 border-teal-600/70 ring-4 ring-teal-500/12'
                  : 'bg-slate-50/90 dark:bg-[#0E1218] border-slate-200/85 dark:border-slate-800'
            }`}
          >
            {/* Visual Animated Digit Layer */}
            <div
              key={amountBumpKey}
              aria-hidden="true"
              className={`pointer-events-none flex items-center justify-center min-h-[56px] font-display font-bold tabular-nums select-none ${
                amountBumpKey > 0 ? 'animate-amount-bump' : ''
              }`}
            >
              <span
                className={`text-3xl sm:text-4xl mr-1.5 transition-colors ${
                  type === 'income'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : type === 'transfer'
                      ? 'text-sky-600 dark:text-sky-400'
                      : type === 'lending'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-teal-700 dark:text-teal-400'
                }`}
              >
                {currencyMeta.symbol}
              </span>

              <span className="flex items-center text-[42px] sm:text-5xl leading-none tracking-[-0.03em]">
                {amount.length === 0 ? (
                  <span className="text-slate-300 dark:text-slate-600">0</span>
                ) : (
                  amount.split('').map((ch, idx) => (
                    <span
                      key={`${idx}-${ch}`}
                      className={`animate-digit-pop ${
                        type === 'income'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : type === 'transfer'
                            ? 'text-sky-700 dark:text-sky-300'
                            : type === 'lending'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {ch}
                    </span>
                  ))
                )}
                {amountFocused && (
                  <span
                    className={`inline-block w-[2.5px] h-9 sm:h-10 rounded-full ml-1 animate-gpay-caret ${
                      type === 'income'
                        ? 'bg-emerald-500'
                        : type === 'transfer'
                          ? 'bg-sky-500'
                          : type === 'lending'
                            ? 'bg-amber-500'
                            : 'bg-teal-600'
                    }`}
                  />
                )}
              </span>
            </div>

            {/* Real Accessible Numeric Input Overlay */}
            <input
              id="expense-amount"
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0.01"
              placeholder="0"
              value={amount}
              onFocus={() => setAmountFocused(true)}
              onBlur={() => setAmountFocused(false)}
              onChange={(e) => {
                triggerHaptic('soft');
                setAmount(e.target.value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
              }}
              aria-invalid={Boolean(errors.amount)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-text"
            />
          </div>

          {/* Quick-add Amount Chips */}
          {showAmountSuggestions && (
            <div className="flex items-center justify-center flex-wrap gap-1.5 mt-3">
              {[50, 100, 200, 500, 1000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickAddAmount(val)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold tabular-nums border active:scale-92 transition-all cursor-pointer ${
                    type === 'income'
                      ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-500/25 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100/80'
                      : type === 'transfer'
                        ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-200/80 dark:border-sky-500/25 text-sky-700 dark:text-sky-300 hover:bg-sky-100/80'
                        : 'bg-slate-100/90 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-600/50 hover:text-teal-700 dark:hover:text-teal-400'
                  }`}
                >
                  +{currencyMeta.symbol}
                  {val}
                </button>
              ))}
            </div>
          )}

          {errors.amount && (
            <p className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.amount}</span>
            </p>
          )}
        </div>

        {/* Account Selector(s) */}
        {type === 'transfer' ? (
          <div className="space-y-3">
            {accounts.length < 2 && (
              <div className="rounded-2xl bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/25 p-3.5 flex items-center justify-between gap-3">
                <p className="text-xs text-sky-800 dark:text-sky-200 leading-relaxed">
                  Add another account (like PhonePe, SBI, or HDFC) to transfer money between them.
                </p>
                <button
                  type="button"
                  onClick={() => openQuickCreate('destination')}
                  className="h-9 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New</span>
                </button>
              </div>
            )}

            <div className="relative space-y-3 pt-1">
              <FloatingSelect
                id="from-account"
                label="From Account"
                accent="sky"
                value={accountId}
                onChange={(e) => {
                  setAccountId(e.target.value);
                  if (errors.accountId || errors.toAccountId) {
                    setErrors((prev) => ({ ...prev, accountId: undefined, toAccountId: undefined }));
                  }
                }}
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                    {acc.id === mainAccountId ? ' (Main)' : ''} ({formatCurrency(balances.get(acc.id) ?? 0, currency)})
                  </option>
                ))}
              </FloatingSelect>

              <div className="flex items-center justify-between -my-1 relative z-10 px-1">
                <div className="w-20" />
                <button
                  type="button"
                  onClick={handleSwapAccounts}
                  disabled={accounts.length < 2}
                  aria-label="Swap accounts"
                  className="w-9 h-9 rounded-full bg-white dark:bg-[#1E242E] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 flex items-center justify-center shadow-xs disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openQuickCreate('destination')}
                  className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Account</span>
                </button>
              </div>

              <div>
                <FloatingSelect
                  id="to-account"
                  label="To Account"
                  accent="sky"
                  error={Boolean(errors.toAccountId)}
                  value={toAccountId}
                  onChange={(e) => {
                    setToAccountId(e.target.value);
                    if (errors.toAccountId) setErrors((prev) => ({ ...prev, toAccountId: undefined }));
                  }}
                >
                  <option value="">Select destination account</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                      {acc.id === mainAccountId ? ' (Main)' : ''} ({formatCurrency(balances.get(acc.id) ?? 0, currency)})
                    </option>
                  ))}
                </FloatingSelect>
                {errors.toAccountId && (
                  <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.toAccountId}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Live balance preview */}
            {hasValidAmount && fromAccount && toAccount && fromAccount.id !== toAccount.id && (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/70 dark:border-slate-800 px-4 py-3 text-xs space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 truncate pr-2">
                    {fromAccount.name}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    {formatCurrency(fromBalance, currency)} →{' '}
                    <span className="text-rose-600 dark:text-rose-400">
                      {formatCurrency(fromBalance - parsedAmount, currency)}
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 truncate pr-2">
                    {toAccount.name}
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    {formatCurrency(toBalance, currency)} →{' '}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(toBalance + parsedAmount, currency)}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                {type === 'income' || (type === 'lending' && lendingDirection === 'borrowed')
                  ? 'Receive in Account'
                  : 'Pay from Account'}
              </span>
              <button
                type="button"
                onClick={onManageAccounts}
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Manage All
              </button>
            </div>

            <div
              role="radiogroup"
              aria-label={type === 'income' ? 'Select account to receive income' : 'Select account to pay from'}
              className="grid grid-cols-2 sm:grid-cols-3 gap-2.5"
            >
              {accounts.map((acc) => {
                const typeMeta = ACCOUNT_TYPE_MAP[acc.type] ?? ACCOUNT_TYPE_MAP.other;
                const Icon = typeMeta.icon;
                const selected = accountId === acc.id;
                const isMain = acc.id === mainAccountId;
                const bal = balances.get(acc.id) ?? 0;

                const selectedRing =
                  type === 'income'
                    ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/70 dark:bg-emerald-500/12 ring-2 ring-emerald-500/20'
                    : 'border-teal-700 dark:border-teal-500 bg-teal-50/70 dark:bg-teal-500/12 ring-2 ring-teal-500/20';

                return (
                  <button
                    key={acc.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setAccountId(acc.id);
                      if (errors.accountId) setErrors((prev) => ({ ...prev, accountId: undefined }));
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer min-w-0 ${
                      selected
                        ? selectedRing
                        : 'border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-[#0E1218] hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5 mb-2">
                      <div
                        className={`w-8 h-8 rounded-xl ${typeMeta.iconBg} ${typeMeta.iconColor} flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06]`}
                      >
                        <Icon className="w-4 h-4" strokeWidth={2.1} />
                      </div>
                      {isMain && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-teal-600 dark:bg-teal-400" />
                          <span>Main</span>
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] font-semibold text-slate-900 dark:text-white truncate leading-tight">
                      {acc.name}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums truncate mt-0.5">
                      {formatCurrency(bal, currency)}
                    </p>
                  </button>
                );
              })}

              {/* Quick Create Account Tile */}
              <button
                type="button"
                onClick={() => openQuickCreate('source')}
                className="p-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-transparent hover:bg-slate-50 dark:hover:bg-[#0E1218] hover:border-teal-600 dark:hover:border-teal-500 flex flex-col items-center justify-center gap-1.5 min-h-[96px] text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-all active:scale-[0.98] cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <Plus className="w-4 h-4" strokeWidth={2.4} />
                </div>
                <span className="text-xs font-semibold">New Account</span>
              </button>
            </div>

            {errors.accountId && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.accountId}</span>
              </p>
            )}
          </div>
        )}

        {/* Title (Floating Label) */}
        <div className="pt-1">
          <FloatingInput
            id="expense-title"
            type="text"
            label={
              type === 'income'
                ? 'Income Title'
                : type === 'transfer'
                  ? 'Title (optional)'
                  : type === 'lending'
                    ? 'Person Name'
                    : 'Expense Title'
            }
            accent={fieldAccent}
            value={title}
            maxLength={80}
            error={Boolean(errors.title)}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
          />
          {errors.title && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.title}</span>
            </p>
          )}
        </div>

        {/* Auto-assigned Lending Category Info */}
        {type === 'lending' && (
          <div className="space-y-2.5">
            <div className="rounded-2xl bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 p-3.5 flex items-center gap-3">
              <CategoryBadge
                emoji={LENDING_CATEGORY_META.emoji}
                iconBg={LENDING_CATEGORY_META.iconBg}
                size="md"
              />
              <div className="min-w-0">
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Category: {LENDING_CATEGORY_META.label}
                </p>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80 leading-relaxed">
                  Kept separate from regular Expense &amp; Income totals. Your account balance updates accurately.
                </p>
              </div>
            </div>

            {!isEditing && (
              <label className="flex items-center gap-2.5 px-1 py-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={trackInLedger}
                  onChange={(e) => setTrackInLedger(e.target.checked)}
                  className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
                />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Also track repayment in Lending &amp; Borrowing ledger
                </span>
              </label>
            )}
          </div>
        )}

        {/* Category (Expense / Income only) - Modern Apple-style Grid Picker */}
        {type !== 'transfer' && type !== 'lending' && (
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="block text-sm font-semibold text-slate-800 dark:text-slate-200">
                {type === 'income' ? 'Income Source' : 'Category'}
              </span>
              {onManageCategories && (
                <button
                  type="button"
                  onClick={onManageCategories}
                  className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Manage Categories
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[280px] overflow-y-auto p-1 -m-1 no-scrollbar">
              {categoryOptions.map((item) => {
                const isSelected = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'other' || item.id === 'other_income') {
                        openCustomCatModal(type === 'income' ? 'income' : 'expense');
                        return;
                      }
                      setCategory(item.id);
                      if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
                    }}
                    aria-pressed={isSelected}
                    className={`group relative rounded-2xl px-2 py-2.5 border text-left transition-all duration-150 active:scale-[0.96] cursor-pointer flex flex-col items-center justify-center gap-1.5 min-h-[88px] ${
                      isSelected
                        ? 'bg-teal-50/90 dark:bg-teal-500/15 border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/25 shadow-sm'
                        : 'bg-white dark:bg-[#14181F] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/90 dark:hover:bg-slate-800/45'
                    }`}
                  >
                    {isSelected && (
                      <span
                        className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-teal-600 dark:bg-teal-500 text-white flex items-center justify-center shadow-xs"
                        aria-hidden="true"
                      >
                        <Check className="w-2.5 h-2.5" strokeWidth={3.5} />
                      </span>
                    )}
                    <CategoryBadge
                      emoji={item.emoji}
                      iconBg={item.iconBg}
                      size="md"
                      selected={isSelected}
                      className="group-hover:scale-105"
                    />
                    <span
                      className={`text-[11px] font-semibold text-center truncate w-full px-0.5 leading-tight ${
                        isSelected
                          ? 'text-teal-900 dark:text-teal-200'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {errors.category && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.category}</span>
              </p>
            )}
          </div>
        )}

        {/* Date (Floating Label) */}
        <div className="pt-1">
          <FloatingInput
            id="expense-date"
            type="date"
            label="Date"
            accent={fieldAccent}
            value={date}
            error={Boolean(errors.date)}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
          />
          {errors.date && (
            <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errors.date}</span>
            </p>
          )}
        </div>

        {/* Optional Note (Floating Label) */}
        <div className="pt-1">
          <FloatingTextarea
            id="expense-note"
            label="Note (optional)"
            accent={fieldAccent}
            rows={2}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[15px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            className={`h-12 rounded-2xl text-white text-[15px] font-semibold shadow-sm active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap ${primaryButtonClass}`}
          >
            {saveLabel}
          </button>
        </div>
      </form>

      {/* Quick Create Account Modal (Wallet-style color preview, Apple emojis, no autoFocus) */}
      {quickCreateTarget &&
        (() => {
          const previewMeta = ACCOUNT_TYPE_MAP[newAccType] ?? ACCOUNT_TYPE_MAP.upi;
          const previewColor = ACCOUNT_COLOR_MAP[newAccColor] ?? ACCOUNT_COLORS[0];
          const previewBal = newAccOpening.trim() && Number.isFinite(Number(newAccOpening))
            ? Number(newAccOpening)
            : 0;

          return createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Create new account"
            >
              <button
                type="button"
                onClick={() => setQuickCreateTarget(null)}
                className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs animate-fade-in cursor-pointer"
                aria-label="Close dialog"
              />

              <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                      New Account
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Customize type, card color, and emoji
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickCreateTarget(null)}
                    className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Apple-Wallet Style Card Preview */}
                <div
                  className="relative overflow-hidden rounded-[22px] p-4.5 mb-5 text-white shadow-lg transition-all duration-300"
                  style={{
                    background: `linear-gradient(135deg, ${previewColor.cardFrom} 0%, ${previewColor.cardTo} 100%)`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-white/12 blur-2xl"
                  />
                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-[14px] bg-white/20 backdrop-blur-md ring-1 ring-inset ring-white/30 flex items-center justify-center shrink-0">
                        <span className="emoji-apple text-[24px] leading-none">{newAccEmoji}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-white truncate">
                          {newAccName.trim() || previewMeta.label}
                        </p>
                        <p className="text-[11px] font-medium text-white/80">
                          {previewMeta.shortLabel}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/70 px-2 py-0.5 rounded-md bg-white/12">
                      Card
                    </span>
                  </div>
                  <div className="relative z-10 mt-4 flex items-baseline justify-between gap-2">
                    <span className="text-[11px] font-medium text-white/75">Opening Balance</span>
                    <p className="font-display text-xl font-bold text-white tabular-nums tracking-tight">
                      {formatCurrency(previewBal, currency)}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleQuickCreateSubmit} noValidate className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Account Type
                    </span>
                    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Account type">
                      {ACCOUNT_TYPES.map((t) => {
                        const selected = newAccType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              const prevMeta = ACCOUNT_TYPE_MAP[newAccType];
                              setNewAccType(t.id);
                              if (newAccColor === prevMeta.defaultColor) setNewAccColor(t.defaultColor);
                              if (newAccEmoji === prevMeta.emoji) setNewAccEmoji(t.emoji);
                            }}
                            className={`relative py-2 px-1 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 cursor-pointer ${
                              selected
                                ? 'border-teal-600 dark:border-teal-400 bg-teal-50/85 dark:bg-teal-500/15 text-teal-900 dark:text-teal-200 ring-2 ring-teal-500/25 shadow-xs'
                                : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0E1218] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                            }`}
                          >
                            <CategoryBadge
                              emoji={t.emoji}
                              iconBg={t.iconBg}
                              size="xs"
                              selected={selected}
                            />
                            <span className="text-[10px] font-semibold leading-none truncate max-w-full">
                              {t.shortLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Card Color
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {ACCOUNT_COLORS.map((c) => {
                        const selected = newAccColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setNewAccColor(c.id)}
                            aria-label={`${c.label} color`}
                            title={c.label}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer active:scale-92 ${
                              selected
                                ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#14181F] ring-slate-900 dark:ring-white scale-108 shadow-sm'
                                : 'opacity-85 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${c.cardFrom} 0%, ${c.cardTo} 100%)`,
                            }}
                          >
                            {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Choose Emoji
                    </span>
                    <div className="grid grid-cols-6 gap-1.5 max-h-[118px] overflow-y-auto p-1 -m-1 no-scrollbar">
                      {ACCOUNT_EMOJI_OPTIONS.map((opt) => {
                        const selected = newAccEmoji === opt.emoji;
                        return (
                          <button
                            key={opt.emoji}
                            type="button"
                            onClick={() => setNewAccEmoji(opt.emoji)}
                            title={opt.label}
                            aria-label={opt.label}
                            aria-pressed={selected}
                            className={`h-11 rounded-2xl border flex items-center justify-center transition-all cursor-pointer active:scale-92 ${
                              selected
                                ? `${previewColor.iconBg} border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/25 emoji-squircle scale-[1.04]`
                                : 'bg-slate-50/90 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                            }`}
                          >
                            <span className="emoji-apple relative z-10 text-[21px] leading-none">
                              {opt.emoji}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-1">
                    <FloatingInput
                      id="quick-account-name"
                      type="text"
                      label="Account Name"
                      value={newAccName}
                      maxLength={40}
                      error={Boolean(newAccError && !newAccName.trim())}
                      onChange={(e) => {
                        setNewAccName(e.target.value);
                        if (newAccError) setNewAccError(null);
                      }}
                    />
                  </div>

                  <div className="pt-1">
                    <FloatingInput
                      id="quick-account-balance"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      label="Opening Balance"
                      prefix={currencyMeta.symbol}
                      value={newAccOpening}
                      inputClassName="font-bold tabular-nums"
                      onChange={(e) => {
                        setNewAccOpening(e.target.value);
                        if (newAccError) setNewAccError(null);
                      }}
                    />
                  </div>

                  {newAccError && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{newAccError}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setQuickCreateTarget(null)}
                      className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Create &amp; Select
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* Custom Category Modal (opened via "Other" tile, portaled to body) */}
      {customCatModalKind &&
        (() => {
          const previewEmoji = CUSTOM_CATEGORY_EMOJI_MAP[customCatIcon] ?? '✨';
          const previewColor =
            CUSTOM_CATEGORY_COLOR_MAP[customCatColor] ?? CUSTOM_CATEGORY_COLORS[0];

          return createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label={
                customCatModalKind === 'income'
                  ? 'Create custom income source'
                  : 'Create custom category'
              }
            >
              <button
                type="button"
                onClick={() => setCustomCatModalKind(null)}
                className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in cursor-pointer"
                aria-label="Close dialog"
              />

              <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <CategoryBadge emoji={previewEmoji} iconBg={previewColor.iconBg} size="md" />
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                        {customCatModalKind === 'income'
                          ? 'Custom Income Source'
                          : 'Custom Category'}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Create your own or use plain Other
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomCatModalKind(null)}
                    className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <form onSubmit={handleCustomCatSubmit} noValidate className="space-y-4">
                  <div className="pt-1">
                    <FloatingInput
                      id="custom-category-name"
                      type="text"
                      label={customCatModalKind === 'income' ? 'Income Source Name' : 'Category Name'}
                      value={customCatName}
                      maxLength={24}
                      error={Boolean(customCatError)}
                      onChange={(e) => {
                        setCustomCatName(e.target.value);
                        if (customCatError) setCustomCatError(null);
                      }}
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Choose Color
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CUSTOM_CATEGORY_COLORS.map((c) => {
                        const selected = customCatColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setCustomCatColor(c.id)}
                            aria-label={`${c.label} color`}
                            title={c.label}
                            className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer active:scale-92 ${
                              selected
                                ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#14181F] ring-slate-900 dark:ring-white scale-105'
                                : 'opacity-85 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{ backgroundColor: c.swatch }}
                          >
                            {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Choose Emoji
                    </span>
                    <div className="grid grid-cols-6 gap-2 max-h-[184px] overflow-y-auto p-1 -m-1 no-scrollbar">
                      {CUSTOM_CATEGORY_ICONS.map((opt) => {
                        const selected = customCatIcon === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCustomCatIcon(opt.id)}
                            title={opt.label}
                            aria-label={opt.label}
                            aria-pressed={selected}
                            className={`relative h-12 rounded-2xl border flex items-center justify-center transition-all cursor-pointer active:scale-92 ${
                              selected
                                ? `${previewColor.iconBg} border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/25 emoji-squircle scale-[1.04]`
                                : 'bg-slate-50/90 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:scale-[1.03]'
                            }`}
                          >
                            <span className="emoji-apple relative z-10 text-[22px] leading-none">
                              {opt.emoji}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {customCatError && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{customCatError}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={handleUsePlainOther}
                      className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Use &ldquo;Other&rdquo;
                    </button>
                    <button
                      type="submit"
                      className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Create &amp; Select
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          );
        })()}
    </div>
  );
}
