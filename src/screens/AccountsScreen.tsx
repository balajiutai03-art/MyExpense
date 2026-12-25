import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowLeftRight,
  Check,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCOUNT_COLORS,
  ACCOUNT_COLOR_MAP,
  ACCOUNT_EMOJI_OPTIONS,
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_MAP,
  CURRENCY_MAP,
  getAccountAppearance,
  getTransactionCategoryMeta,
} from '../constants/categories';
import {
  calculateAccountBalances,
  formatCurrency,
  formatPrivateBalance,
} from '../lib/format';
import type {
  Account,
  AccountType,
  CurrencyCode,
  Transaction,
  TransactionCategoryId,
} from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FloatingInput } from '../components/FloatingField';

interface AccountsScreenProps {
  accounts: Account[];
  mainAccountId: string;
  transactions: Transaction[];
  currency: CurrencyCode;
  privacyHidden?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  onTogglePrivacy?: () => void;
  onSetMainAccount: (accountId: string) => void;
  onViewAccountTransactions: (accountId: string) => void;
  onStartTransfer: () => void;
  onStartIncome: () => void;
  onCreateAccount: (input: {
    name: string;
    type: AccountType;
    color?: string;
    emoji?: string;
    openingBalance: number;
    setAsMain?: boolean;
  }) => string | null;
  onUpdateAccount: (
    accountId: string,
    input: {
      name: string;
      type: AccountType;
      color?: string;
      emoji?: string;
      openingBalance: number;
      setAsMain?: boolean;
    },
  ) => string | null;
  onDeleteAccount: (accountId: string) => void;
}

export function AccountsScreen({
  accounts,
  mainAccountId,
  transactions,
  currency,
  privacyHidden = false,
  privacyMaskStyle = 'dots',
  onTogglePrivacy,
  onSetMainAccount,
  onViewAccountTransactions,
  onStartTransfer,
  onStartIncome,
  onCreateAccount,
  onUpdateAccount,
  onDeleteAccount,
}: AccountsScreenProps) {
  const currencyMeta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;
  const useBlur = privacyHidden && privacyMaskStyle === 'blur';
  const formatAccountBal = (amount: number) =>
    formatPrivateBalance(amount, currency, privacyHidden, privacyMaskStyle);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<AccountType>('bank');
  const [newColor, setNewColor] = useState('indigo');
  const [newEmoji, setNewEmoji] = useState('🏦');
  const [newOpeningBalance, setNewOpeningBalance] = useState('');
  const [newSetAsMain, setNewSetAsMain] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<AccountType>('bank');
  const [editColor, setEditColor] = useState('indigo');
  const [editEmoji, setEditEmoji] = useState('🏦');
  const [editOpeningBalance, setEditOpeningBalance] = useState('0');
  const [editSetAsMain, setEditSetAsMain] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Account | null>(null);

  useEffect(() => {
    if (!createOpen && !editingAccount) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCreateOpen(false);
        setEditingAccount(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [createOpen, editingAccount]);

  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );

  const totalBalance = useMemo(() => {
    let sum = 0;
    for (const v of balances.values()) sum += v;
    return sum;
  }, [balances]);

  const activeMethodTotals = useMemo(() => {
    let cash = 0;
    let upi = 0;
    let bank = 0;
    let cardOther = 0;
    let cashCount = 0;
    let upiCount = 0;
    let bankCount = 0;
    let cardOtherCount = 0;

    for (const acc of accounts) {
      const bal = balances.get(acc.id) ?? 0;
      if (acc.type === 'cash') {
        cash += bal;
        cashCount += 1;
      } else if (acc.type === 'upi') {
        upi += bal;
        upiCount += 1;
      } else if (acc.type === 'bank') {
        bank += bal;
        bankCount += 1;
      } else {
        cardOther += bal;
        cardOtherCount += 1;
      }
    }

    return [
      {
        key: 'cash',
        label: 'Cash',
        amount: cash,
        count: cashCount,
        emoji: '💵',
        iconBg: ACCOUNT_TYPE_MAP.cash.iconBg,
      },
      {
        key: 'upi',
        label: 'PhonePe / UPI',
        amount: upi,
        count: upiCount,
        emoji: '📱',
        iconBg: ACCOUNT_TYPE_MAP.upi.iconBg,
      },
      {
        key: 'bank',
        label: 'Bank',
        amount: bank,
        count: bankCount,
        emoji: '🏦',
        iconBg: ACCOUNT_TYPE_MAP.bank.iconBg,
      },
      {
        key: 'card',
        label: 'Card & Other',
        amount: cardOther,
        count: cardOtherCount,
        emoji: '💳',
        iconBg: ACCOUNT_TYPE_MAP.card.iconBg,
      },
    ].filter((group) => group.count > 0);
  }, [accounts, balances]);

  const txCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      map.set(tx.accountId, (map.get(tx.accountId) ?? 0) + 1);
      if (tx.type === 'transfer' && tx.toAccountId && tx.toAccountId !== tx.accountId) {
        map.set(tx.toAccountId, (map.get(tx.toAccountId) ?? 0) + 1);
      }
    }
    return map;
  }, [transactions]);

  const incomeSummary = useMemo(() => {
    const accountNameMap = new Map(accounts.map((acc) => [acc.id, acc.name]));
    const incomeTxs = transactions.filter((tx) => tx.type === 'income');
    const total = incomeTxs.reduce((sum, tx) => sum + tx.amount, 0);

    const bySource = new Map<
      TransactionCategoryId,
      { amount: number; count: number; accounts: Set<string> }
    >();

    for (const tx of incomeTxs) {
      const prev = bySource.get(tx.category) ?? {
        amount: 0,
        count: 0,
        accounts: new Set<string>(),
      };
      prev.amount += tx.amount;
      prev.count += 1;
      const accName = accountNameMap.get(tx.accountId);
      if (accName) prev.accounts.add(accName);
      bySource.set(tx.category, prev);
    }

    const sources = Array.from(bySource.entries())
      .map(([id, data]) => ({
        id,
        meta: getTransactionCategoryMeta(id),
        amount: data.amount,
        count: data.count,
        percent: total > 0 ? (data.amount / total) * 100 : 0,
        accountNames: Array.from(data.accounts),
      }))
      .sort((a, b) => b.amount - a.amount);

    return { total, count: incomeTxs.length, sources };
  }, [accounts, transactions]);

  const mainAccount = accounts.find((acc) => acc.id === mainAccountId) ?? accounts[0];

  const openCreateModal = () => {
    setNewName('');
    setNewType('bank');
    setNewColor(ACCOUNT_TYPE_MAP.bank.defaultColor);
    setNewEmoji(ACCOUNT_TYPE_MAP.bank.emoji);
    setNewOpeningBalance('');
    setNewSetAsMain(false);
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    const parsedBalance = newOpeningBalance.trim() ? Number(newOpeningBalance.trim()) : 0;
    if (!Number.isFinite(parsedBalance)) {
      setCreateError('Enter a valid opening balance.');
      return;
    }
    const error = onCreateAccount({
      name: newName,
      type: newType,
      color: newColor,
      emoji: newEmoji,
      openingBalance: Math.round(parsedBalance * 100) / 100,
      setAsMain: newSetAsMain,
    });
    if (error) {
      setCreateError(error);
      return;
    }
    setCreateOpen(false);
    setNewName('');
    setNewType('bank');
    setNewColor(ACCOUNT_TYPE_MAP.bank.defaultColor);
    setNewEmoji(ACCOUNT_TYPE_MAP.bank.emoji);
    setNewOpeningBalance('');
    setNewSetAsMain(false);
    setCreateError(null);
  };

  const openEdit = (account: Account) => {
    const appearance = getAccountAppearance(account);
    setEditingAccount(account);
    setEditName(account.name);
    setEditType(account.type);
    setEditColor(appearance.colorOption.id);
    setEditEmoji(appearance.emoji);
    setEditOpeningBalance(String(account.openingBalance));
    setEditSetAsMain(account.id === (mainAccount?.id ?? mainAccountId));
    setEditError(null);
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    const parsedBalance = editOpeningBalance.trim() ? Number(editOpeningBalance.trim()) : 0;
    if (!Number.isFinite(parsedBalance)) {
      setEditError('Enter a valid opening balance.');
      return;
    }
    const error = onUpdateAccount(editingAccount.id, {
      name: editName,
      type: editType,
      color: editColor,
      emoji: editEmoji,
      openingBalance: Math.round(parsedBalance * 100) / 100,
      setAsMain: editSetAsMain,
    });
    if (error) {
      setEditError(error);
      return;
    }
    setEditingAccount(null);
    setEditError(null);
  };

  const deleteTargetCount = deleteTarget ? txCounts.get(deleteTarget.id) ?? 0 : 0;

  return (
    <div className="animate-view-enter space-y-5 max-w-3xl">
      {/* Total Balance Hero Card */}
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

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[11px] font-semibold tracking-[0.08em] text-teal-100/90 uppercase">
                Total Balance
              </p>
              {onTogglePrivacy && (
                <button
                  type="button"
                  onClick={onTogglePrivacy}
                  aria-label={privacyHidden ? 'Show account balances' : 'Hide account balances'}
                  title={privacyHidden ? 'Show account balances' : 'Hide account balances'}
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer active:scale-92 shrink-0"
                >
                  {privacyHidden ? (
                    <EyeOff className="w-3.5 h-3.5" strokeWidth={2.2} />
                  ) : (
                    <Eye className="w-3.5 h-3.5" strokeWidth={2.2} />
                  )}
                </button>
              )}
            </div>
            <p
              className={`font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] tabular-nums leading-tight transition-[filter] duration-200 ${
                useBlur ? 'privacy-blur-amount' : ''
              }`}
            >
              {formatAccountBal(totalBalance)}
            </p>
            {mainAccount && (
              <p className="text-xs text-teal-100/80 mt-2">
                Main: {mainAccount.name}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartIncome}
              className="h-10 px-3.5 rounded-xl bg-white/18 hover:bg-white/28 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-sm border border-white/15 transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Income</span>
            </button>
            <button
              type="button"
              onClick={onStartTransfer}
              className="h-10 px-3.5 rounded-xl bg-white/12 hover:bg-white/22 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-sm border border-white/15 transition-all cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Transfer</span>
            </button>
          </div>
        </div>
      </section>

      {/* Active Type Split (only shown when 2+ method types exist) */}
      {activeMethodTotals.length >= 2 && (
        <section
          aria-label="Balance by account type"
          className={`grid gap-3 ${
            activeMethodTotals.length === 2
              ? 'grid-cols-2'
              : activeMethodTotals.length === 3
                ? 'grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-4'
          }`}
        >
          {activeMethodTotals.map((group) => (
              <div
                key={group.key}
                className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-3.5 sm:p-4 surface-card min-w-0"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <CategoryBadge emoji={group.emoji} iconBg={group.iconBg} size="xs" />
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {group.label}
                  </p>
                </div>
                <p
                  className={`font-display text-base sm:text-lg font-bold tracking-tight tabular-nums truncate transition-[filter] duration-200 ${
                    group.amount < 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-white'
                  } ${useBlur ? 'privacy-blur-amount' : ''}`}
                >
                  {formatAccountBal(group.amount)}
                </p>
              </div>
          ))}
        </section>
      )}

      {/* My Accounts & Main Account List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3 px-0.5">
          <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
            My Accounts
          </h2>
          <button
            type="button"
            onClick={openCreateModal}
            className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 active:scale-[0.97] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.6} />
            <span>Add</span>
          </button>
        </div>

        <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
          {accounts.map((account, idx) => {
            const { typeMeta, colorOption, emoji } = getAccountAppearance(account);
            const balance = balances.get(account.id) ?? 0;
            const count = txCounts.get(account.id) ?? 0;
            const isMain = account.id === (mainAccount?.id ?? mainAccountId);
            const canDelete = accounts.length > 1;

            return (
              <div key={account.id}>
                <div className="relative px-4 sm:px-5 py-3.5 flex items-center gap-2.5 sm:gap-3">
                  <span
                    className="w-1 h-8 rounded-full shrink-0 opacity-90"
                    style={{ backgroundColor: colorOption.swatch }}
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    onClick={() => onViewAccountTransactions(account.id)}
                    className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <CategoryBadge emoji={emoji} iconBg={colorOption.iconBg} size="lg" />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <p className="text-[15px] font-semibold text-slate-900 dark:text-white truncate group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                          {account.name}
                        </p>
                        {isMain && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400 shrink-0">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: colorOption.swatch }}
                            />
                            <span>Main</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate tabular-nums">
                        {typeMeta.shortLabel} · {count} {count === 1 ? 'entry' : 'entries'}
                      </p>
                    </div>

                    <div className="text-right pr-0.5 shrink-0">
                      <p
                        className={`text-[15px] font-bold tabular-nums transition-[filter] duration-200 ${
                          balance < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-900 dark:text-white'
                        } ${useBlur ? 'privacy-blur-amount' : ''}`}
                      >
                        {formatAccountBal(balance)}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isMain && (
                      <button
                        type="button"
                        onClick={() => onSetMainAccount(account.id)}
                        aria-label={`Set ${account.name} as main account`}
                        title="Set as Main Account"
                        className="h-8 px-2.5 rounded-xl text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Set Main
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEdit(account)}
                      aria-label={`Edit ${account.name}`}
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(account)}
                        aria-label={`Delete ${account.name}`}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {idx < accounts.length - 1 && (
                  <div className="h-px bg-slate-100 dark:bg-slate-800/75 ml-[72px] mr-4 sm:mr-5" />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Income Sources Breakdown (shown only when income exists) */}
      {incomeSummary.sources.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card space-y-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-display text-[17px] font-bold tracking-[-0.01em] text-slate-900 dark:text-white">
              Income Sources
            </h2>
            <p className="font-display text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums shrink-0">
              +{formatCurrency(incomeSummary.total, currency)}
            </p>
          </div>

          <div className="space-y-4">
            {incomeSummary.sources.map((src) => (
                <div key={src.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryBadge emoji={src.meta.emoji} iconBg={src.meta.iconBg} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {src.meta.label}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {src.accountNames.join(', ')}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        +{formatCurrency(src.amount, currency)}
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                        {src.percent.toFixed(0)}%
                      </p>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(3, src.percent)}%` }}
                      className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400 transition-all duration-300"
                    />
                  </div>
                </div>
            ))}
          </div>
        </section>
      )}

      {/* Add Account Modal (Wallet-style preview, full-color Apple emojis, color design, no autoFocus) */}
      {createOpen &&
        (() => {
          const previewMeta = ACCOUNT_TYPE_MAP[newType] ?? ACCOUNT_TYPE_MAP.bank;
          const previewColor = ACCOUNT_COLOR_MAP[newColor] ?? ACCOUNT_COLORS[0];
          const previewBal = newOpeningBalance.trim() && Number.isFinite(Number(newOpeningBalance))
            ? Number(newOpeningBalance)
            : 0;

          return createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Add account"
            >
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs animate-fade-in cursor-pointer"
                aria-label="Close add dialog"
              />

              <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl px-6 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] animate-sheet-up">
                <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4 sm:hidden" />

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
                    onClick={() => setCreateOpen(false)}
                    className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                        <span className="emoji-apple text-[24px] leading-none">{newEmoji}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-white truncate">
                          {newName.trim() || previewMeta.label}
                        </p>
                        <p className="text-[11px] font-medium text-white/80">
                          {previewMeta.shortLabel}
                          {newSetAsMain ? ' · Main Account' : ''}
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

                <form onSubmit={handleCreate} noValidate className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Account Type
                    </span>
                    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Account type">
                      {ACCOUNT_TYPES.map((t) => {
                        const selected = newType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              const prevMeta = ACCOUNT_TYPE_MAP[newType];
                              setNewType(t.id);
                              if (newColor === prevMeta.defaultColor) setNewColor(t.defaultColor);
                              if (newEmoji === prevMeta.emoji) setNewEmoji(t.emoji);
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
                        const selected = newColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setNewColor(c.id)}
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
                        const selected = newEmoji === opt.emoji;
                        return (
                          <button
                            key={opt.emoji}
                            type="button"
                            onClick={() => setNewEmoji(opt.emoji)}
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
                      id="new-account-name"
                      type="text"
                      label="Account Name"
                      value={newName}
                      maxLength={40}
                      error={Boolean(createError && !newName.trim())}
                      onChange={(e) => {
                        setNewName(e.target.value);
                        if (createError) setCreateError(null);
                      }}
                    />
                  </div>

                  <div className="pt-1">
                    <FloatingInput
                      id="new-account-balance"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      label="Opening Balance"
                      prefix={currencyMeta.symbol}
                      value={newOpeningBalance}
                      inputClassName="font-bold tabular-nums"
                      onChange={(e) => {
                        setNewOpeningBalance(e.target.value);
                        if (createError) setCreateError(null);
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={newSetAsMain}
                    onClick={() => setNewSetAsMain((prev) => !prev)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Set as Main Account
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        newSetAsMain
                          ? 'bg-teal-700 border-teal-700 dark:bg-teal-500 dark:border-teal-500 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#14181F]'
                      }`}
                    >
                      {newSetAsMain && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>

                  {createError && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{createError}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setCreateOpen(false)}
                      className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* Edit Account Modal (matching Wallet-style preview, colors, Apple emojis, no autoFocus) */}
      {editingAccount &&
        (() => {
          const previewMeta = ACCOUNT_TYPE_MAP[editType] ?? ACCOUNT_TYPE_MAP.bank;
          const previewColor = ACCOUNT_COLOR_MAP[editColor] ?? ACCOUNT_COLORS[0];
          const previewBal = editOpeningBalance.trim() && Number.isFinite(Number(editOpeningBalance))
            ? Number(editOpeningBalance)
            : 0;

          return createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Edit account"
            >
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs animate-fade-in cursor-pointer"
                aria-label="Close edit dialog"
              />

              <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl px-6 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] animate-sheet-up">
                <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4 sm:hidden" />

                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Edit Account
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingAccount(null)}
                    className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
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
                        <span className="emoji-apple text-[24px] leading-none">{editEmoji}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-display text-[15px] font-bold text-white truncate">
                          {editName.trim() || previewMeta.label}
                        </p>
                        <p className="text-[11px] font-medium text-white/80">
                          {previewMeta.shortLabel}
                          {editSetAsMain ? ' · Main Account' : ''}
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

                <form onSubmit={handleEditSubmit} noValidate className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Account Type
                    </span>
                    <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Account type">
                      {ACCOUNT_TYPES.map((t) => {
                        const selected = editType === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => {
                              const prevMeta = ACCOUNT_TYPE_MAP[editType];
                              setEditType(t.id);
                              if (editColor === prevMeta.defaultColor) setEditColor(t.defaultColor);
                              if (editEmoji === prevMeta.emoji) setEditEmoji(t.emoji);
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
                        const selected = editColor === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setEditColor(c.id)}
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
                        const selected = editEmoji === opt.emoji;
                        return (
                          <button
                            key={opt.emoji}
                            type="button"
                            onClick={() => setEditEmoji(opt.emoji)}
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
                      id="edit-account-name"
                      type="text"
                      label="Account Name"
                      value={editName}
                      maxLength={40}
                      error={Boolean(editError && !editName.trim())}
                      onChange={(e) => {
                        setEditName(e.target.value);
                        if (editError) setEditError(null);
                      }}
                    />
                  </div>

                  <div className="pt-1">
                    <FloatingInput
                      id="edit-account-balance"
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      label="Opening Balance"
                      prefix={currencyMeta.symbol}
                      value={editOpeningBalance}
                      inputClassName="font-bold tabular-nums"
                      onChange={(e) => {
                        setEditOpeningBalance(e.target.value);
                        if (editError) setEditError(null);
                      }}
                    />
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={editSetAsMain}
                    onClick={() => setEditSetAsMain((prev) => !prev)}
                    className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-left cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Set as Main Account
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                        editSetAsMain
                          ? 'bg-teal-700 border-teal-700 dark:bg-teal-500 dark:border-teal-500 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-[#14181F]'
                      }`}
                    >
                      {editSetAsMain && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                  </button>

                  {editError && (
                    <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{editError}</span>
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setEditingAccount(null)}
                      className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body,
          );
        })()}

      {/* Delete Account Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Account?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.name}"? ${
                deleteTargetCount === 0
                  ? 'This account has no transactions.'
                  : `All ${deleteTargetCount} ${deleteTargetCount === 1 ? 'transaction' : 'transactions'} linked to it will also be deleted.`
              }`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteAccount(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
