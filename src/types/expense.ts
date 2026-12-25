export type TransactionType = 'expense' | 'income' | 'transfer' | 'lending';

export type CategoryId =
  | 'food'
  | 'groceries'
  | 'travel'
  | 'fuel'
  | 'car_wash'
  | 'vehicle_service'
  | 'shopping'
  | 'bills'
  | 'mobile_recharge'
  | 'electricity'
  | 'internet'
  | 'gas'
  | 'water_bill'
  | 'rent'
  | 'home_care'
  | 'emi'
  | 'subscription'
  | 'health'
  | 'personal_care'
  | 'entertainment'
  | 'education'
  | 'gifts'
  | 'pets'
  | 'other';

export type IncomeCategoryId =
  | 'salary'
  | 'business'
  | 'freelance'
  | 'gift'
  | 'refund'
  | 'interest'
  | 'other_income';

export type TransactionCategoryId = CategoryId | IncomeCategoryId | 'transfer' | 'lending' | (string & {});

export type AccountType = 'bank' | 'upi' | 'cash' | 'card' | 'other';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AccentTheme = 'emerald' | 'ocean' | 'indigo' | 'sunset' | 'rose' | 'slate';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CustomCategory {
  id: string;
  kind: 'expense' | 'income';
  label: string;
  icon: string;
  color: string;
}

export interface CategoryOverride {
  id: string;
  label?: string;
  icon?: string;
  color?: string;
  hidden?: boolean;
}

export type AppRoute =
  | 'home'
  | 'assistant'
  | 'add'
  | 'transactions'
  | 'statistics'
  | 'accounts'
  | 'categories'
  | 'budget'
  | 'udhaar'
  | 'calendar'
  | 'labs'
  | 'job_profile'
  | 'widget'
  | 'configuration'
  | 'dashboard'
  | 'settings'
  | 'backup'
  | 'updates'
  | 'about';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  color?: string;
  emoji?: string;
  openingBalance: number;
  createdAt: string; // ISO timestamp
}

export interface Transaction {
  id: string;
  type: TransactionType;
  accountId: string; // Source account for expense/transfer/lent, destination for income/borrowed
  toAccountId?: string; // Destination account for transfers
  lendingDirection?: UdhaarDirection; // 'lent' = money given (out), 'borrowed' = money taken (in)
  amount: number;
  title: string;
  category: TransactionCategoryId;
  date: string; // Local calendar date in YYYY-MM-DD
  note?: string;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface TransactionInput {
  type: TransactionType;
  accountId: string;
  toAccountId?: string;
  lendingDirection?: UdhaarDirection;
  amount: number;
  title: string;
  category: TransactionCategoryId;
  date: string;
  note?: string;
}

export type AppSoundEffect =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'notification'
  | 'success'
  | 'delete'
  | 'error';

export type SoundPresetId =
  | 'cash_register'
  | 'clinking_coins'
  | 'coin_win'
  | 'pay_confirm'
  | 'success_chime'
  | 'positive_bell'
  | 'transfer_whoosh'
  | 'soft_remove'
  | 'chime_classic'
  | 'coin_drop'
  | 'gpay_spark'
  | 'coin_cascade'
  | 'glide_whoosh'
  | 'crystal_bell'
  | 'double_tap'
  | 'zen_marimba'
  | 'soft_down'
  | 'low_alert'
  | 'silent';

export interface AppSettings {
  theme: ThemeMode;
  accentTheme?: AccentTheme;
  currency: CurrencyCode;
  animationsEnabled?: boolean;
  amountSuggestionsEnabled?: boolean;
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  deviceNotificationsEnabled?: boolean;
  soundMap?: Partial<Record<AppSoundEffect, SoundPresetId>>;
  launchAnimationEnabled?: boolean;
  pinLockEnabled?: boolean;
  biometricLockEnabled?: boolean;
  appPin?: string;
  privacyModeEnabled?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  privacyAutoHideOnOpen?: boolean;
  privacyPinLockEnabled?: boolean;
  privacyPin?: string;
  expenseCategoryOrder?: string[];
  incomeCategoryOrder?: string[];
}

export interface BudgetConfig {
  monthlyLimit: number; // 0 means not set
  categoryLimits: Partial<Record<string, number>>;
}

export type UdhaarDirection = 'lent' | 'borrowed';

export interface UdhaarPayment {
  id: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
}

export interface UdhaarEntry {
  id: string;
  person: string;
  phone?: string;
  direction: UdhaarDirection; // lent = to receive (lena hai), borrowed = to pay (dena hai)
  amount: number;
  paidAmount: number;
  date: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  note?: string;
  payments: UdhaarPayment[];
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface BackupPayload {
  app: 'My Expense';
  schemaVersion: 1;
  appVersion: string;
  exportedAt: string;
  settings: AppSettings;
  onboardingCompleted: boolean;
  accounts?: Account[];
  activeAccountId?: string;
  budget?: BudgetConfig;
  customCategories?: CustomCategory[];
  categoryOverrides?: CategoryOverride[];
  udhaar?: UdhaarEntry[];
  transactions: Transaction[];
}

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
  locale: string;
}
