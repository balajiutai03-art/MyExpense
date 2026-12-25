import { CURRENCY_MAP } from '../constants/categories';
import type { PrivacyMaskStyle } from './privacy';
import type { Account, CurrencyCode, Transaction } from '../types/expense';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateString(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(y, m - 1, d);
  return (
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function getMonthKey(dateISO: string): string {
  return dateISO.slice(0, 7);
}

export function parseLocalDate(dateISO: string): Date {
  const [y, m, d] = dateISO.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatHeaderDate(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDisplayDate(dateISO: string): string {
  if (!isValidDateString(dateISO)) return dateISO;
  const today = getTodayISO();
  if (dateISO === today) return 'Today';

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yISO = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (dateISO === yISO) return 'Yesterday';

  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseLocalDate(dateISO));
}

export function formatFullDate(dateISO: string): string {
  if (!isValidDateString(dateISO)) return dateISO;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseLocalDate(dateISO));
}

export function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(y, m - 1, 1));
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
): string {
  const meta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safeAmount - Math.round(safeAmount)) > 0.004;

  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function formatPrivateBalance(
  amount: number,
  currency: CurrencyCode = 'INR',
  hidden: boolean = false,
  maskStyle: PrivacyMaskStyle = 'dots',
): string {
  if (hidden && maskStyle === 'dots') {
    const meta = CURRENCY_MAP[currency] ?? CURRENCY_MAP.INR;
    return `${meta.symbol} •••••`;
  }
  return formatCurrency(amount, currency);
}

export function formatTimestamp(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function sortTransactionsLatestFirst(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function calculateMonthTotal(transactions: Transaction[], monthKey: string): number {
  return transactions.reduce((sum, tx) => {
    if (tx.type === 'expense' && getMonthKey(tx.date) === monthKey && Number.isFinite(tx.amount)) {
      return sum + tx.amount;
    }
    return sum;
  }, 0);
}

export function calculateMonthIncome(transactions: Transaction[], monthKey: string): number {
  return transactions.reduce((sum, tx) => {
    if (tx.type === 'income' && getMonthKey(tx.date) === monthKey && Number.isFinite(tx.amount)) {
      return sum + tx.amount;
    }
    return sum;
  }, 0);
}

export function calculateAccountBalances(
  accounts: Account[],
  transactions: Transaction[],
): Map<string, number> {
  const balances = new Map<string, number>();
  for (const acc of accounts) {
    balances.set(acc.id, Number.isFinite(acc.openingBalance) ? acc.openingBalance : 0);
  }

  for (const tx of transactions) {
    if (!Number.isFinite(tx.amount)) continue;

    if (tx.type === 'income') {
      if (balances.has(tx.accountId)) {
        balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) + tx.amount);
      }
    } else if (tx.type === 'expense') {
      if (balances.has(tx.accountId)) {
        balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) - tx.amount);
      }
    } else if (tx.type === 'transfer') {
      if (balances.has(tx.accountId)) {
        balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) - tx.amount);
      }
      if (tx.toAccountId && balances.has(tx.toAccountId)) {
        balances.set(tx.toAccountId, (balances.get(tx.toAccountId) ?? 0) + tx.amount);
      }
    } else if (tx.type === 'lending') {
      if (balances.has(tx.accountId)) {
        const delta = tx.lendingDirection === 'borrowed' ? tx.amount : -tx.amount;
        balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) + delta);
      }
    }
  }

  return balances;
}

export function calculateTotalBalance(
  accounts: Account[],
  transactions: Transaction[],
): number {
  const balances = calculateAccountBalances(accounts, transactions);
  let total = 0;
  for (const val of balances.values()) {
    total += val;
  }
  return total;
}

export function getAvailableMonthKeys(transactions: Transaction[]): string[] {
  const keys = new Set<string>();
  keys.add(getCurrentMonthKey());
  for (const tx of transactions) {
    if (isValidDateString(tx.date)) {
      keys.add(getMonthKey(tx.date));
    }
  }
  return Array.from(keys).sort((a, b) => b.localeCompare(a));
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function getElapsedDaysForMonth(monthKey: string): number {
  const currentMonth = getCurrentMonthKey();
  if (monthKey === currentMonth) {
    return Math.max(1, new Date().getDate());
  }
  return getDaysInMonth(monthKey);
}

export function calculateTodayStats(transactions: Transaction[]): {
  total: number;
  count: number;
} {
  const todayISO = getTodayISO();
  let total = 0;
  let count = 0;
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.date === todayISO && Number.isFinite(tx.amount)) {
      total += tx.amount;
      count += 1;
    }
  }
  return { total, count };
}

export function formatShortMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    year: '2-digit',
  }).format(new Date(y, m - 1, 1));
}
