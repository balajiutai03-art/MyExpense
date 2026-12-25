import {
  APP_VERSION,
  CURRENCY_MAP,
  CUSTOM_CATEGORY_COLOR_MAP,
  CUSTOM_CATEGORY_ICON_MAP,
  isValidCustomCategoryId,
  VALID_ACCENT_THEMES,
  VALID_ACCOUNT_TYPES,
  VALID_ALL_CATEGORY_IDS,
  VALID_CATEGORY_IDS,
} from '../constants/categories';
import { DEFAULT_SOUND_MAP, VALID_SOUND_PRESETS } from './sounds';
import { isValidDateString, sortTransactionsLatestFirst } from './format';
import type {
  AccentTheme,
  Account,
  AccountType,
  AppSettings,
  AppSoundEffect,
  BackupPayload,
  BudgetConfig,
  CategoryOverride,
  CurrencyCode,
  CustomCategory,
  SoundPresetId,
  ThemeMode,
  Transaction,
  TransactionCategoryId,
  TransactionType,
  UdhaarDirection,
  UdhaarEntry,
  UdhaarPayment,
} from '../types/expense';

const TRANSACTIONS_KEY = 'my_expense_transactions_v1';
const ACCOUNTS_KEY = 'my_expense_accounts_v1';
const ACTIVE_ACCOUNT_KEY = 'my_expense_active_account_v1';
const SETTINGS_KEY = 'my_expense_settings_v1';
const ONBOARDING_KEY = 'my_expense_onboarding_v1';
const BUDGET_KEY = 'my_expense_budget_v1';
const CUSTOM_CATEGORIES_KEY = 'my_expense_custom_categories_v1';
const CATEGORY_OVERRIDES_KEY = 'my_expense_category_overrides_v1';
const UDHAAR_KEY = 'my_expense_udhaar_v1';

const VALID_THEMES = new Set<ThemeMode>(['light', 'dark', 'system']);
const VALID_TRANSACTION_TYPES = new Set<TransactionType>(['expense', 'income', 'transfer', 'lending']);

export const DEFAULT_ACCOUNT_ID = 'default';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accentTheme: 'emerald',
  currency: 'INR',
  animationsEnabled: true,
  amountSuggestionsEnabled: false,
  soundEnabled: true,
  vibrationEnabled: true,
  deviceNotificationsEnabled: true,
  soundMap: { ...DEFAULT_SOUND_MAP },
  launchAnimationEnabled: false,
};

export const DEFAULT_BUDGET: BudgetConfig = {
  monthlyLimit: 0,
  categoryLimits: {},
};

export function createDefaultAccount(): Account {
  return {
    id: DEFAULT_ACCOUNT_ID,
    name: 'Cash',
    type: 'cash',
    openingBalance: 0,
    createdAt: new Date().toISOString(),
  };
}

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeAccount(raw: unknown): Account | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || item.id.trim().length === 0) return null;
  if (typeof item.name !== 'string' || item.name.trim().length === 0) return null;
  if (typeof item.createdAt !== 'string' || Number.isNaN(Date.parse(item.createdAt))) {
    return null;
  }

  const type: AccountType =
    typeof item.type === 'string' && VALID_ACCOUNT_TYPES.has(item.type as AccountType)
      ? (item.type as AccountType)
      : 'bank';

  const openingBalance =
    typeof item.openingBalance === 'number' && Number.isFinite(item.openingBalance)
      ? Math.round(item.openingBalance * 100) / 100
      : 0;

  const color =
    typeof item.color === 'string' && item.color.trim().length > 0 && item.color.length <= 24
      ? item.color.trim()
      : undefined;

  const emoji =
    typeof item.emoji === 'string' && item.emoji.trim().length > 0 && item.emoji.length <= 16
      ? item.emoji.trim()
      : undefined;

  return {
    id: item.id,
    name: item.name.trim(),
    type,
    color,
    emoji,
    openingBalance,
    createdAt: item.createdAt,
  };
}

function isStrictValidAccount(raw: unknown): raw is Account {
  if (!raw || typeof raw !== 'object') return false;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || item.id.trim().length === 0) return false;
  if (typeof item.name !== 'string' || item.name.trim().length === 0) return false;
  if (typeof item.createdAt !== 'string' || Number.isNaN(Date.parse(item.createdAt))) {
    return false;
  }
  if (item.type !== undefined && (typeof item.type !== 'string' || !VALID_ACCOUNT_TYPES.has(item.type as AccountType))) {
    return false;
  }
  if (item.color !== undefined && typeof item.color !== 'string') {
    return false;
  }
  if (item.emoji !== undefined && typeof item.emoji !== 'string') {
    return false;
  }
  if (
    item.openingBalance !== undefined &&
    (typeof item.openingBalance !== 'number' || !Number.isFinite(item.openingBalance))
  ) {
    return false;
  }
  return true;
}

function isValidTransaction(raw: unknown): raw is Record<string, unknown> {
  if (!raw || typeof raw !== 'object') return false;
  const item = raw as Record<string, unknown>;

  if (typeof item.id !== 'string' || item.id.trim().length === 0) return false;
  if (
    item.type !== undefined &&
    (typeof item.type !== 'string' || !VALID_TRANSACTION_TYPES.has(item.type as TransactionType))
  ) {
    return false;
  }
  if (
    item.accountId !== undefined &&
    (typeof item.accountId !== 'string' || item.accountId.trim().length === 0)
  ) {
    return false;
  }
  if (
    item.toAccountId !== undefined &&
    (typeof item.toAccountId !== 'string' || item.toAccountId.trim().length === 0)
  ) {
    return false;
  }
  if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) {
    return false;
  }
  if (typeof item.title !== 'string' || item.title.trim().length === 0) return false;
  if (
    typeof item.category !== 'string' ||
    (!VALID_ALL_CATEGORY_IDS.has(item.category) && !isValidCustomCategoryId(item.category))
  ) {
    return false;
  }
  if (typeof item.date !== 'string' || !isValidDateString(item.date)) return false;
  if (item.note !== undefined && typeof item.note !== 'string') return false;
  if (typeof item.createdAt !== 'string' || Number.isNaN(Date.parse(item.createdAt))) {
    return false;
  }
  if (typeof item.updatedAt !== 'string' || Number.isNaN(Date.parse(item.updatedAt))) {
    return false;
  }

  return true;
}

function normalizeTransaction(
  item: Record<string, unknown>,
  fallbackAccountId: string,
): Transaction {
  const type: TransactionType =
    typeof item.type === 'string' && VALID_TRANSACTION_TYPES.has(item.type as TransactionType)
      ? (item.type as TransactionType)
      : 'expense';

  return {
    id: item.id as string,
    type,
    accountId: typeof item.accountId === 'string' ? item.accountId : fallbackAccountId,
    toAccountId:
      type === 'transfer' && typeof item.toAccountId === 'string'
        ? item.toAccountId
        : undefined,
    lendingDirection:
      type === 'lending'
        ? item.lendingDirection === 'borrowed'
          ? 'borrowed'
          : 'lent'
        : undefined,
    amount: Math.round((item.amount as number) * 100) / 100,
    title: (item.title as string).trim(),
    category: type === 'lending' ? 'lending' : (item.category as TransactionCategoryId),
    date: item.date as string,
    note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : undefined,
    createdAt: item.createdAt as string,
    updatedAt: item.updatedAt as string,
  };
}

export function loadAccounts(): Account[] {
  if (!canUseStorage()) return [createDefaultAccount()];
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) {
      const initial = [createDefaultAccount()];
      saveAccounts(initial);
      return initial;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [createDefaultAccount()];
    const valid = parsed.map(normalizeAccount).filter((a): a is Account => a !== null);
    if (valid.length === 0) return [createDefaultAccount()];
    return valid;
  } catch {
    return [createDefaultAccount()];
  }
}

export function saveAccounts(accounts: Account[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveAccountId(accounts: Account[]): string {
  const fallback = accounts[0]?.id ?? DEFAULT_ACCOUNT_ID;
  if (!canUseStorage()) return fallback;
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_KEY);
    if (saved && accounts.some((acc) => acc.id === saved)) {
      return saved;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function saveActiveAccountId(accountId: string): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(ACTIVE_ACCOUNT_KEY, accountId);
    return true;
  } catch {
    return false;
  }
}

export function loadTransactions(fallbackAccountId: string = DEFAULT_ACCOUNT_ID): Transaction[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(TRANSACTIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const migrated = parsed
      .filter(isValidTransaction)
      .map((item) => normalizeTransaction(item, fallbackAccountId));
    return sortTransactionsLatestFirst(migrated);
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
    return true;
  } catch {
    return false;
  }
}

export function loadSettings(): AppSettings {
  if (!canUseStorage()) return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const theme =
      typeof parsed.theme === 'string' && VALID_THEMES.has(parsed.theme as ThemeMode)
        ? (parsed.theme as ThemeMode)
        : DEFAULT_SETTINGS.theme;
    const accentTheme =
      typeof parsed.accentTheme === 'string' && VALID_ACCENT_THEMES.has(parsed.accentTheme as AccentTheme)
        ? (parsed.accentTheme as AccentTheme)
        : DEFAULT_SETTINGS.accentTheme;
    const currency =
      typeof parsed.currency === 'string' && parsed.currency in CURRENCY_MAP
        ? (parsed.currency as CurrencyCode)
        : DEFAULT_SETTINGS.currency;

    const animationsEnabled =
      typeof parsed.animationsEnabled === 'boolean' ? parsed.animationsEnabled : true;
    const amountSuggestionsEnabled =
      typeof parsed.amountSuggestionsEnabled === 'boolean'
        ? parsed.amountSuggestionsEnabled
        : false;
    const soundEnabled =
      typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true;
    const vibrationEnabled =
      typeof parsed.vibrationEnabled === 'boolean' ? parsed.vibrationEnabled : true;
    const deviceNotificationsEnabled =
      typeof parsed.deviceNotificationsEnabled === 'boolean'
        ? parsed.deviceNotificationsEnabled
        : true;
    const launchAnimationEnabled =
      typeof parsed.launchAnimationEnabled === 'boolean'
        ? parsed.launchAnimationEnabled
        : true;
    const soundMap = normalizeSoundMap(parsed.soundMap);
    const pinLockEnabled =
      typeof parsed.pinLockEnabled === 'boolean' ? parsed.pinLockEnabled : false;
    const biometricLockEnabled =
      typeof parsed.biometricLockEnabled === 'boolean' ? parsed.biometricLockEnabled : false;
    const appPin =
      typeof parsed.appPin === 'string' && parsed.appPin.length >= 4 ? parsed.appPin : undefined;
    const privacyModeEnabled =
      typeof parsed.privacyModeEnabled === 'boolean' ? parsed.privacyModeEnabled : false;
    const privacyMaskStyle =
      parsed.privacyMaskStyle === 'blur' ? 'blur' : 'dots';
    const privacyAutoHideOnOpen =
      typeof parsed.privacyAutoHideOnOpen === 'boolean' ? parsed.privacyAutoHideOnOpen : false;
    const privacyPinLockEnabled =
      typeof parsed.privacyPinLockEnabled === 'boolean' ? parsed.privacyPinLockEnabled : false;
    const privacyPin =
      typeof parsed.privacyPin === 'string' && /^\d{4,6}$/.test(parsed.privacyPin)
        ? parsed.privacyPin
        : undefined;
    const expenseCategoryOrder = Array.isArray(parsed.expenseCategoryOrder)
      ? parsed.expenseCategoryOrder.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80)
      : undefined;
    const incomeCategoryOrder = Array.isArray(parsed.incomeCategoryOrder)
      ? parsed.incomeCategoryOrder.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80)
      : undefined;

    return {
      theme,
      accentTheme,
      currency,
      animationsEnabled,
      amountSuggestionsEnabled,
      soundEnabled,
      vibrationEnabled,
      deviceNotificationsEnabled,
      soundMap,
      launchAnimationEnabled,
      pinLockEnabled,
      biometricLockEnabled,
      appPin,
      privacyModeEnabled,
      privacyMaskStyle,
      privacyAutoHideOnOpen,
      privacyPinLockEnabled: privacyPinLockEnabled && Boolean(privacyPin),
      privacyPin,
      expenseCategoryOrder,
      incomeCategoryOrder,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function normalizeSoundMap(
  raw: unknown,
): Partial<Record<AppSoundEffect, SoundPresetId>> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Partial<Record<AppSoundEffect, SoundPresetId>> = {};
  let hasAny = false;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (
      key in DEFAULT_SOUND_MAP &&
      typeof value === 'string' &&
      VALID_SOUND_PRESETS.has(value as SoundPresetId)
    ) {
      out[key as AppSoundEffect] = value as SoundPresetId;
      hasAny = true;
    }
  }
  if (!hasAny) return undefined;

  const isLegacyDefault =
    out.expense === 'chime_classic' &&
    out.income === 'gpay_spark' &&
    out.transfer === 'glide_whoosh' &&
    out.notification === 'crystal_bell' &&
    out.success === 'double_tap' &&
    out.delete === 'soft_down' &&
    out.error === 'low_alert';

  return isLegacyDefault ? { ...DEFAULT_SOUND_MAP } : out;
}

export function saveSettings(settings: AppSettings): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function loadOnboardingCompleted(): boolean {
  if (!canUseStorage()) return false;
  try {
    return localStorage.getItem(ONBOARDING_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveOnboardingCompleted(completed: boolean): void {
  if (!canUseStorage()) return;
  try {
    localStorage.setItem(ONBOARDING_KEY, completed ? 'true' : 'false');
  } catch {
    // ignore storage write failures
  }
}

function normalizeBudget(raw: unknown): BudgetConfig {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return DEFAULT_BUDGET;
  }
  const obj = raw as Record<string, unknown>;
  const monthlyLimit =
    typeof obj.monthlyLimit === 'number' && Number.isFinite(obj.monthlyLimit) && obj.monthlyLimit > 0
      ? Math.round(obj.monthlyLimit * 100) / 100
      : 0;

  const categoryLimits: Partial<Record<string, number>> = {};
  if (obj.categoryLimits && typeof obj.categoryLimits === 'object' && !Array.isArray(obj.categoryLimits)) {
    for (const [key, val] of Object.entries(obj.categoryLimits as Record<string, unknown>)) {
      if (
        (VALID_CATEGORY_IDS.has(key as never) || isValidCustomCategoryId(key)) &&
        typeof val === 'number' &&
        Number.isFinite(val) &&
        val > 0
      ) {
        categoryLimits[key] = Math.round(val * 100) / 100;
      }
    }
  }

  return { monthlyLimit, categoryLimits };
}

function normalizeCustomCategory(raw: unknown): CustomCategory | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !isValidCustomCategoryId(item.id)) return null;
  if (item.kind !== 'expense' && item.kind !== 'income') return null;
  if (typeof item.label !== 'string') return null;
  const label = item.label.trim().slice(0, 32);
  if (!label) return null;
  const icon =
    typeof item.icon === 'string' && item.icon in CUSTOM_CATEGORY_ICON_MAP ? item.icon : 'tag';
  const color =
    typeof item.color === 'string' && item.color in CUSTOM_CATEGORY_COLOR_MAP
      ? item.color
      : 'teal';
  return { id: item.id, kind: item.kind, label, icon, color };
}

export function loadCustomCategories(): CustomCategory[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(CUSTOM_CATEGORIES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: CustomCategory[] = [];
    for (const item of parsed) {
      const norm = normalizeCustomCategory(item);
      if (norm && !seen.has(norm.id)) {
        seen.add(norm.id);
        result.push(norm);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function saveCustomCategories(categories: CustomCategory[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(CUSTOM_CATEGORIES_KEY, JSON.stringify(categories));
    return true;
  } catch {
    return false;
  }
}

function normalizeCategoryOverride(raw: unknown): CategoryOverride | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== 'string' ||
    !VALID_ALL_CATEGORY_IDS.has(item.id) ||
    item.id === 'transfer' ||
    item.id === 'lending'
  ) {
    return null;
  }
  const out: CategoryOverride = { id: item.id };
  if (typeof item.label === 'string' && item.label.trim()) {
    out.label = item.label.trim().slice(0, 32);
  }
  if (typeof item.icon === 'string' && item.icon in CUSTOM_CATEGORY_ICON_MAP) {
    out.icon = item.icon;
  }
  if (typeof item.color === 'string' && item.color in CUSTOM_CATEGORY_COLOR_MAP) {
    out.color = item.color;
  }
  if (typeof item.hidden === 'boolean') {
    out.hidden = item.hidden;
  }
  if (!out.label && !out.icon && !out.color && out.hidden === undefined) {
    return null;
  }
  return out;
}

export function loadCategoryOverrides(): CategoryOverride[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(CATEGORY_OVERRIDES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: CategoryOverride[] = [];
    for (const item of parsed) {
      const norm = normalizeCategoryOverride(item);
      if (norm && !seen.has(norm.id)) {
        seen.add(norm.id);
        result.push(norm);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function saveCategoryOverrides(overrides: CategoryOverride[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(CATEGORY_OVERRIDES_KEY, JSON.stringify(overrides));
    return true;
  } catch {
    return false;
  }
}

export function loadBudget(): BudgetConfig {
  if (!canUseStorage()) return DEFAULT_BUDGET;
  try {
    const raw = localStorage.getItem(BUDGET_KEY);
    if (!raw) return DEFAULT_BUDGET;
    return normalizeBudget(JSON.parse(raw));
  } catch {
    return DEFAULT_BUDGET;
  }
}

export function saveBudget(budget: BudgetConfig): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(BUDGET_KEY, JSON.stringify(budget));
    return true;
  } catch {
    return false;
  }
}

function normalizeUdhaarPayment(raw: unknown): UdhaarPayment | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) {
    return null;
  }
  if (typeof item.date !== 'string' || !isValidDateString(item.date)) return null;
  return {
    id: item.id,
    amount: Math.round(item.amount * 100) / 100,
    date: item.date,
    note: typeof item.note === 'string' && item.note.trim() ? item.note.trim().slice(0, 120) : undefined,
  };
}

function normalizeUdhaarEntry(raw: unknown): UdhaarEntry | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.person !== 'string' || !item.person.trim()) return null;
  if (item.direction !== 'lent' && item.direction !== 'borrowed') return null;
  if (typeof item.amount !== 'number' || !Number.isFinite(item.amount) || item.amount <= 0) {
    return null;
  }
  if (typeof item.date !== 'string' || !isValidDateString(item.date)) return null;

  const amount = Math.round(item.amount * 100) / 100;
  const rawPayments = Array.isArray(item.payments)
    ? item.payments.map(normalizeUdhaarPayment).filter((p): p is UdhaarPayment => p !== null)
    : [];
  const rawPaid =
    typeof item.paidAmount === 'number' && Number.isFinite(item.paidAmount) && item.paidAmount >= 0
      ? Math.round(item.paidAmount * 100) / 100
      : rawPayments.reduce((sum, p) => sum + p.amount, 0);
  const paidAmount = Math.min(amount, Math.round(rawPaid * 100) / 100);
  const nowISO = new Date().toISOString();

  return {
    id: item.id,
    person: item.person.trim().slice(0, 80),
    phone:
      typeof item.phone === 'string' && item.phone.trim()
        ? item.phone.trim().slice(0, 24)
        : undefined,
    direction: item.direction as UdhaarDirection,
    amount,
    paidAmount,
    date: item.date,
    dueDate:
      typeof item.dueDate === 'string' && isValidDateString(item.dueDate)
        ? item.dueDate
        : undefined,
    note:
      typeof item.note === 'string' && item.note.trim()
        ? item.note.trim().slice(0, 200)
        : undefined,
    payments: rawPayments,
    createdAt:
      typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
        ? item.createdAt
        : nowISO,
    updatedAt:
      typeof item.updatedAt === 'string' && !Number.isNaN(Date.parse(item.updatedAt))
        ? item.updatedAt
        : nowISO,
  };
}

export function loadUdhaar(): UdhaarEntry[] {
  if (!canUseStorage()) return [];
  try {
    const raw = localStorage.getItem(UDHAAR_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: UdhaarEntry[] = [];
    for (const candidate of parsed) {
      const norm = normalizeUdhaarEntry(candidate);
      if (norm && !seen.has(norm.id)) {
        seen.add(norm.id);
        out.push(norm);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function saveUdhaar(entries: UdhaarEntry[]): boolean {
  if (!canUseStorage()) return false;
  try {
    localStorage.setItem(UDHAAR_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function resetAllAppData(): void {
  if (!canUseStorage()) return;
  const keys = [
    TRANSACTIONS_KEY,
    ACCOUNTS_KEY,
    ACTIVE_ACCOUNT_KEY,
    SETTINGS_KEY,
    ONBOARDING_KEY,
    BUDGET_KEY,
    CUSTOM_CATEGORIES_KEY,
    CATEGORY_OVERRIDES_KEY,
    UDHAAR_KEY,
    'my_expense_notifications_v1',
    'my_expense_widget_prefs_v1',
    'my_expense_last_update_check_v1',
    'my_expense_ai_guide_seen_v1',
    'my_expense_ai_lang_v1',
    'my_expense_ai_autosave_v1',
  ];
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

export function buildBackupPayload(
  transactions: Transaction[],
  settings: AppSettings,
  onboardingCompleted: boolean,
  accounts: Account[],
  activeAccountId: string,
  budget?: BudgetConfig,
  customCategories?: CustomCategory[],
  categoryOverrides?: CategoryOverride[],
  udhaar?: UdhaarEntry[],
): BackupPayload {
  return {
    app: 'My Expense',
    schemaVersion: 1,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    settings,
    onboardingCompleted,
    accounts,
    activeAccountId,
    budget,
    customCategories,
    categoryOverrides,
    udhaar,
    transactions: sortTransactionsLatestFirst(transactions),
  };
}

export interface BackupValidationResult {
  valid: true;
  payload: BackupPayload;
}

export interface BackupValidationError {
  valid: false;
  error: string;
}

export function parseAndValidateBackup(
  jsonText: string,
): BackupValidationResult | BackupValidationError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      valid: false,
      error: 'The selected file is not valid JSON. Please choose a My Expense backup file.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      valid: false,
      error: 'Backup file format is invalid. Expected a My Expense backup object.',
    };
  }

  const obj = parsed as Record<string, unknown>;

  if (obj.app !== 'My Expense') {
    return {
      valid: false,
      error: 'This file was not exported from My Expense.',
    };
  }

  if (obj.schemaVersion !== 1) {
    return {
      valid: false,
      error: 'Unsupported backup version. Please use a compatible backup file.',
    };
  }

  let validAccounts: Account[] = [createDefaultAccount()];
  if (obj.accounts !== undefined) {
    if (!Array.isArray(obj.accounts) || obj.accounts.length === 0) {
      return {
        valid: false,
        error: 'Backup file contains an invalid accounts list.',
      };
    }
    const seenAccountIds = new Set<string>();
    const checkedAccounts: Account[] = [];
    for (let i = 0; i < obj.accounts.length; i++) {
      const candidate = obj.accounts[i];
      if (!isStrictValidAccount(candidate)) {
        return {
          valid: false,
          error: `Account #${i + 1} in the backup file has invalid or missing fields.`,
        };
      }
      if (seenAccountIds.has(candidate.id)) {
        return {
          valid: false,
          error: `Backup file contains a duplicate account ID (${candidate.id}).`,
        };
      }
      const normalized = normalizeAccount(candidate);
      if (!normalized) {
        return {
          valid: false,
          error: `Account #${i + 1} in the backup file could not be read.`,
        };
      }
      seenAccountIds.add(normalized.id);
      checkedAccounts.push(normalized);
    }
    validAccounts = checkedAccounts;
  }

  const accountIdSet = new Set(validAccounts.map((acc) => acc.id));
  const fallbackAccountId = validAccounts[0].id;
  const activeAccountId =
    typeof obj.activeAccountId === 'string' && accountIdSet.has(obj.activeAccountId)
      ? obj.activeAccountId
      : fallbackAccountId;

  if (!Array.isArray(obj.transactions)) {
    return {
      valid: false,
      error: 'Backup file is missing a valid list of transactions.',
    };
  }

  const seenIds = new Set<string>();
  const validTransactions: Transaction[] = [];

  for (let i = 0; i < obj.transactions.length; i++) {
    const candidate = obj.transactions[i];
    if (!isValidTransaction(candidate)) {
      return {
        valid: false,
        error: `Transaction #${i + 1} in the backup file has invalid or missing fields.`,
      };
    }
    const normalized = normalizeTransaction(candidate, fallbackAccountId);
    if (seenIds.has(normalized.id)) {
      return {
        valid: false,
        error: `Backup file contains a duplicate transaction ID (${normalized.id}).`,
      };
    }
    seenIds.add(normalized.id);
    if (!accountIdSet.has(normalized.accountId)) {
      normalized.accountId = fallbackAccountId;
    }
    if (
      normalized.type === 'transfer' &&
      (!normalized.toAccountId || !accountIdSet.has(normalized.toAccountId))
    ) {
      return {
        valid: false,
        error: `Transfer #${i + 1} references an account that is missing from the backup.`,
      };
    }
    validTransactions.push(normalized);
  }

  if (!obj.settings || typeof obj.settings !== 'object' || Array.isArray(obj.settings)) {
    return {
      valid: false,
      error: 'Backup file is missing valid app settings.',
    };
  }

  const rawSettings = obj.settings as Record<string, unknown>;
  if (typeof rawSettings.theme !== 'string' || !VALID_THEMES.has(rawSettings.theme as ThemeMode)) {
    return {
      valid: false,
      error: 'Backup file contains an unsupported theme setting.',
    };
  }
  if (typeof rawSettings.currency !== 'string' || !(rawSettings.currency in CURRENCY_MAP)) {
    return {
      valid: false,
      error: 'Backup file contains an unsupported currency setting.',
    };
  }

  const exportedAt =
    typeof obj.exportedAt === 'string' && !Number.isNaN(Date.parse(obj.exportedAt))
      ? obj.exportedAt
      : new Date().toISOString();

  let validCustomCategories: CustomCategory[] | undefined = undefined;
  if (Array.isArray(obj.customCategories)) {
    const seenCat = new Set<string>();
    const checkedCats: CustomCategory[] = [];
    for (const candidate of obj.customCategories) {
      const norm = normalizeCustomCategory(candidate);
      if (norm && !seenCat.has(norm.id)) {
        seenCat.add(norm.id);
        checkedCats.push(norm);
      }
    }
    validCustomCategories = checkedCats;
  }

  let validCategoryOverrides: CategoryOverride[] | undefined = undefined;
  if (Array.isArray(obj.categoryOverrides)) {
    const seenOv = new Set<string>();
    const checkedOv: CategoryOverride[] = [];
    for (const candidate of obj.categoryOverrides) {
      const norm = normalizeCategoryOverride(candidate);
      if (norm && !seenOv.has(norm.id)) {
        seenOv.add(norm.id);
        checkedOv.push(norm);
      }
    }
    validCategoryOverrides = checkedOv;
  }

  let validUdhaar: UdhaarEntry[] | undefined = undefined;
  if (Array.isArray(obj.udhaar)) {
    const seenUdh = new Set<string>();
    const checkedUdh: UdhaarEntry[] = [];
    for (const candidate of obj.udhaar) {
      const norm = normalizeUdhaarEntry(candidate);
      if (norm && !seenUdh.has(norm.id)) {
        seenUdh.add(norm.id);
        checkedUdh.push(norm);
      }
    }
    validUdhaar = checkedUdh;
  }

  return {
    valid: true,
    payload: {
      app: 'My Expense',
      schemaVersion: 1,
      appVersion: typeof obj.appVersion === 'string' ? obj.appVersion : APP_VERSION,
      exportedAt,
      settings: {
        theme: rawSettings.theme as ThemeMode,
        accentTheme:
          typeof rawSettings.accentTheme === 'string' &&
          VALID_ACCENT_THEMES.has(rawSettings.accentTheme as AccentTheme)
            ? (rawSettings.accentTheme as AccentTheme)
            : 'emerald',
        currency: rawSettings.currency as CurrencyCode,
        animationsEnabled:
          typeof rawSettings.animationsEnabled === 'boolean'
            ? rawSettings.animationsEnabled
            : true,
        amountSuggestionsEnabled:
          typeof rawSettings.amountSuggestionsEnabled === 'boolean'
            ? rawSettings.amountSuggestionsEnabled
            : false,
        soundEnabled:
          typeof rawSettings.soundEnabled === 'boolean' ? rawSettings.soundEnabled : true,
        vibrationEnabled:
          typeof rawSettings.vibrationEnabled === 'boolean'
            ? rawSettings.vibrationEnabled
            : true,
        deviceNotificationsEnabled:
          typeof rawSettings.deviceNotificationsEnabled === 'boolean'
            ? rawSettings.deviceNotificationsEnabled
            : true,
        soundMap: normalizeSoundMap(rawSettings.soundMap),
        launchAnimationEnabled:
          typeof rawSettings.launchAnimationEnabled === 'boolean'
            ? rawSettings.launchAnimationEnabled
            : true,
        privacyModeEnabled:
          typeof rawSettings.privacyModeEnabled === 'boolean'
            ? rawSettings.privacyModeEnabled
            : false,
        privacyMaskStyle: rawSettings.privacyMaskStyle === 'blur' ? 'blur' : 'dots',
        privacyAutoHideOnOpen:
          typeof rawSettings.privacyAutoHideOnOpen === 'boolean'
            ? rawSettings.privacyAutoHideOnOpen
            : false,
        privacyPinLockEnabled:
          rawSettings.privacyPinLockEnabled === true &&
          typeof rawSettings.privacyPin === 'string' &&
          /^\d{4,6}$/.test(rawSettings.privacyPin),
        privacyPin:
          typeof rawSettings.privacyPin === 'string' && /^\d{4,6}$/.test(rawSettings.privacyPin)
            ? rawSettings.privacyPin
            : undefined,
        expenseCategoryOrder: Array.isArray(rawSettings.expenseCategoryOrder)
          ? rawSettings.expenseCategoryOrder.filter(
              (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80,
            )
          : undefined,
        incomeCategoryOrder: Array.isArray(rawSettings.incomeCategoryOrder)
          ? rawSettings.incomeCategoryOrder.filter(
              (id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 80,
            )
          : undefined,
      },
      onboardingCompleted:
        typeof obj.onboardingCompleted === 'boolean' ? obj.onboardingCompleted : true,
      accounts: validAccounts,
      activeAccountId,
      budget: obj.budget !== undefined ? normalizeBudget(obj.budget) : undefined,
      customCategories: validCustomCategories,
      categoryOverrides: validCategoryOverrides,
      udhaar: validUdhaar,
      transactions: sortTransactionsLatestFirst(validTransactions),
    },
  };
}
