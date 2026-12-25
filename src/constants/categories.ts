import {
  Utensils,
  Car,
  ShoppingBag,
  ReceiptText,
  Home,
  HeartPulse,
  Clapperboard,
  GraduationCap,
  MoreHorizontal,
  Briefcase,
  Store,
  Laptop,
  Gift,
  RotateCcw,
  Percent,
  CircleDollarSign,
  ArrowLeftRight,
  Landmark,
  Smartphone,
  Banknote,
  CreditCard,
  Wallet,
  ShoppingBasket,
  Fuel,
  Droplets,
  Wrench,
  Zap,
  Wifi,
  Flame,
  Waves,
  Hammer,
  Repeat,
  Scissors,
  PawPrint,
  Tag,
  Coffee,
  ShoppingCart,
  Bus,
  Bike,
  Plane,
  Gamepad2,
  Music,
  Dumbbell,
  Heart,
  Stethoscope,
  BookOpen,
  PiggyBank,
  TrendingUp,
  Sparkles,
  UtensilsCrossed,
  ShieldCheck,
  Star,
  HandCoins,
  type LucideIcon,
} from 'lucide-react';
import type {
  AccentTheme,
  AccountType,
  CategoryId,
  CategoryOverride,
  CurrencyCode,
  CurrencyMeta,
  CustomCategory,
  IncomeCategoryId,
  TransactionCategoryId,
} from '../types/expense';

export const APP_NAME = 'My Expense';
export const APP_VERSION = '1.0.0';

export interface CategoryMeta<T extends string = string> {
  id: T;
  label: string;
  emoji: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

export const CATEGORIES: CategoryMeta<CategoryId>[] = [
  {
    id: 'food',
    label: 'Food & Dining',
    emoji: '🍔',
    icon: UtensilsCrossed,
    iconBg: 'bg-gradient-to-br from-orange-50 to-amber-100/90 dark:from-orange-500/22 dark:to-amber-500/12',
    iconColor: 'text-orange-600 dark:text-orange-400',
  },
  {
    id: 'groceries',
    label: 'Groceries',
    emoji: '🛒',
    icon: ShoppingBasket,
    iconBg: 'bg-gradient-to-br from-lime-50 to-emerald-100/80 dark:from-lime-500/22 dark:to-emerald-500/12',
    iconColor: 'text-lime-700 dark:text-lime-400',
  },
  {
    id: 'travel',
    label: 'Travel',
    emoji: '🚗',
    icon: Car,
    iconBg: 'bg-gradient-to-br from-sky-50 to-blue-100/90 dark:from-sky-500/22 dark:to-blue-500/12',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'fuel',
    label: 'Fuel / Petrol',
    emoji: '⛽',
    icon: Fuel,
    iconBg: 'bg-gradient-to-br from-amber-50 to-orange-100/85 dark:from-amber-500/22 dark:to-orange-500/12',
    iconColor: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'car_wash',
    label: 'Car Wash',
    emoji: '💦',
    icon: Droplets,
    iconBg: 'bg-gradient-to-br from-cyan-50 to-sky-100/90 dark:from-cyan-500/22 dark:to-sky-500/12',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
  },
  {
    id: 'vehicle_service',
    label: 'Vehicle Repair',
    emoji: '🔧',
    icon: Wrench,
    iconBg: 'bg-gradient-to-br from-slate-100 to-slate-200/80 dark:from-slate-600/35 dark:to-slate-700/30',
    iconColor: 'text-slate-700 dark:text-slate-300',
  },
  {
    id: 'shopping',
    label: 'Shopping',
    emoji: '🛍️',
    icon: ShoppingBag,
    iconBg: 'bg-gradient-to-br from-pink-50 to-rose-100/85 dark:from-pink-500/22 dark:to-rose-500/12',
    iconColor: 'text-pink-600 dark:text-pink-400',
  },
  {
    id: 'bills',
    label: 'Bills',
    emoji: '🧾',
    icon: ReceiptText,
    iconBg: 'bg-gradient-to-br from-amber-50 to-yellow-100/90 dark:from-amber-500/22 dark:to-yellow-500/12',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'mobile_recharge',
    label: 'Mobile Recharge',
    emoji: '📱',
    icon: Smartphone,
    iconBg: 'bg-gradient-to-br from-violet-50 to-purple-100/85 dark:from-violet-500/22 dark:to-purple-500/12',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'electricity',
    label: 'Electricity Bill',
    emoji: '⚡',
    icon: Zap,
    iconBg: 'bg-gradient-to-br from-yellow-50 to-amber-100/95 dark:from-yellow-500/22 dark:to-amber-500/12',
    iconColor: 'text-yellow-700 dark:text-yellow-400',
  },
  {
    id: 'internet',
    label: 'Wi-Fi / Internet',
    emoji: '📶',
    icon: Wifi,
    iconBg: 'bg-gradient-to-br from-sky-50 to-indigo-100/80 dark:from-sky-500/22 dark:to-indigo-500/12',
    iconColor: 'text-sky-700 dark:text-sky-400',
  },
  {
    id: 'gas',
    label: 'Gas Cylinder',
    emoji: '🔥',
    icon: Flame,
    iconBg: 'bg-gradient-to-br from-orange-50 to-rose-100/80 dark:from-orange-500/22 dark:to-rose-500/12',
    iconColor: 'text-orange-700 dark:text-orange-400',
  },
  {
    id: 'water_bill',
    label: 'Water Bill',
    emoji: '💧',
    icon: Waves,
    iconBg: 'bg-gradient-to-br from-blue-50 to-cyan-100/90 dark:from-blue-500/22 dark:to-cyan-500/12',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  {
    id: 'rent',
    label: 'Rent',
    emoji: '🏠',
    icon: Home,
    iconBg: 'bg-gradient-to-br from-indigo-50 to-blue-100/85 dark:from-indigo-500/22 dark:to-blue-500/12',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'home_care',
    label: 'Home Repair',
    emoji: '🛠️',
    icon: Hammer,
    iconBg: 'bg-gradient-to-br from-indigo-50 to-slate-200/75 dark:from-indigo-500/22 dark:to-slate-600/25',
    iconColor: 'text-indigo-700 dark:text-indigo-400',
  },
  {
    id: 'emi',
    label: 'EMI / Loan',
    emoji: '💳',
    icon: CreditCard,
    iconBg: 'bg-gradient-to-br from-rose-50 to-orange-100/80 dark:from-rose-500/22 dark:to-orange-500/12',
    iconColor: 'text-rose-700 dark:text-rose-400',
  },
  {
    id: 'subscription',
    label: 'Subscription',
    emoji: '🔁',
    icon: Repeat,
    iconBg: 'bg-gradient-to-br from-purple-50 to-fuchsia-100/80 dark:from-purple-500/22 dark:to-fuchsia-500/12',
    iconColor: 'text-purple-600 dark:text-purple-400',
  },
  {
    id: 'health',
    label: 'Health',
    emoji: '❤️‍🩹',
    icon: HeartPulse,
    iconBg: 'bg-gradient-to-br from-rose-50 to-pink-100/90 dark:from-rose-500/22 dark:to-pink-500/12',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  {
    id: 'personal_care',
    label: 'Personal Care',
    emoji: '🧴',
    icon: Sparkles,
    iconBg: 'bg-gradient-to-br from-fuchsia-50 to-pink-100/90 dark:from-fuchsia-500/22 dark:to-pink-500/12',
    iconColor: 'text-fuchsia-600 dark:text-fuchsia-400',
  },
  {
    id: 'entertainment',
    label: 'Entertainment',
    emoji: '🎬',
    icon: Clapperboard,
    iconBg: 'bg-gradient-to-br from-violet-50 to-indigo-100/90 dark:from-violet-500/22 dark:to-indigo-500/12',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'education',
    label: 'Education',
    emoji: '🎓',
    icon: GraduationCap,
    iconBg: 'bg-gradient-to-br from-teal-50 to-cyan-100/85 dark:from-teal-500/22 dark:to-cyan-500/12',
    iconColor: 'text-teal-700 dark:text-teal-400',
  },
  {
    id: 'gifts',
    label: 'Gift / Family',
    emoji: '🎁',
    icon: Gift,
    iconBg: 'bg-gradient-to-br from-pink-50 to-amber-100/75 dark:from-pink-500/22 dark:to-amber-500/12',
    iconColor: 'text-pink-700 dark:text-pink-400',
  },
  {
    id: 'pets',
    label: 'Pets',
    emoji: '🐾',
    icon: PawPrint,
    iconBg: 'bg-gradient-to-br from-amber-50 to-orange-100/80 dark:from-amber-500/22 dark:to-orange-500/12',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'other',
    label: 'Other',
    emoji: '📦',
    icon: MoreHorizontal,
    iconBg: 'bg-gradient-to-br from-slate-100 to-teal-50/90 dark:from-slate-600/35 dark:to-teal-500/15',
    iconColor: 'text-slate-600 dark:text-slate-300',
  },
];

export const INCOME_CATEGORIES: CategoryMeta<IncomeCategoryId>[] = [
  {
    id: 'salary',
    label: 'Salary',
    emoji: '💼',
    icon: Briefcase,
    iconBg: 'bg-gradient-to-br from-emerald-50 to-teal-100/85 dark:from-emerald-500/22 dark:to-teal-500/12',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'business',
    label: 'Business',
    emoji: '🏪',
    icon: Store,
    iconBg: 'bg-gradient-to-br from-emerald-50 to-green-100/90 dark:from-emerald-500/22 dark:to-green-500/12',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'freelance',
    label: 'Freelance',
    emoji: '💻',
    icon: Laptop,
    iconBg: 'bg-gradient-to-br from-teal-50 to-sky-100/85 dark:from-teal-500/22 dark:to-sky-500/12',
    iconColor: 'text-teal-700 dark:text-teal-400',
  },
  {
    id: 'gift',
    label: 'Gift',
    emoji: '🎁',
    icon: Gift,
    iconBg: 'bg-gradient-to-br from-amber-50 to-rose-100/75 dark:from-amber-500/22 dark:to-rose-500/12',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'refund',
    label: 'Refund',
    emoji: '💸',
    icon: RotateCcw,
    iconBg: 'bg-gradient-to-br from-sky-50 to-emerald-100/80 dark:from-sky-500/22 dark:to-emerald-500/12',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  {
    id: 'interest',
    label: 'Interest',
    emoji: '📈',
    icon: Percent,
    iconBg: 'bg-gradient-to-br from-indigo-50 to-emerald-100/75 dark:from-indigo-500/22 dark:to-emerald-500/12',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'other_income',
    label: 'Other Income',
    emoji: '🐷',
    icon: PiggyBank,
    iconBg: 'bg-gradient-to-br from-pink-50 to-slate-100/90 dark:from-pink-500/18 dark:to-slate-600/25',
    iconColor: 'text-slate-600 dark:text-slate-300',
  },
];

export const TRANSFER_CATEGORY_META: CategoryMeta<'transfer'> = {
  id: 'transfer',
  label: 'Transfer',
  emoji: '🔄',
  icon: ArrowLeftRight,
  iconBg: 'bg-gradient-to-br from-sky-50 to-blue-100/90 dark:from-sky-500/22 dark:to-blue-500/12',
  iconColor: 'text-sky-600 dark:text-sky-400',
};

export const LENDING_CATEGORY_META: CategoryMeta<'lending'> = {
  id: 'lending',
  label: 'Lending',
  emoji: '🤝',
  icon: HandCoins,
  iconBg: 'bg-gradient-to-br from-amber-50 to-orange-100/90 dark:from-amber-500/22 dark:to-orange-500/12',
  iconColor: 'text-amber-700 dark:text-amber-400',
};

export const CATEGORY_MAP: Record<CategoryId, CategoryMeta<CategoryId>> = CATEGORIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CategoryId, CategoryMeta<CategoryId>>,
);

export const INCOME_CATEGORY_MAP: Record<IncomeCategoryId, CategoryMeta<IncomeCategoryId>> =
  INCOME_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<IncomeCategoryId, CategoryMeta<IncomeCategoryId>>,
  );

export const ALL_CATEGORY_MAP: Record<TransactionCategoryId, CategoryMeta<TransactionCategoryId>> = {
  ...CATEGORY_MAP,
  ...INCOME_CATEGORY_MAP,
  transfer: TRANSFER_CATEGORY_META,
  lending: LENDING_CATEGORY_META,
};

export interface AccentThemeMeta {
  id: AccentTheme;
  label: string;
  swatch: string;
  themeColor: string;
}

export const ACCENT_THEMES: AccentThemeMeta[] = [
  { id: 'emerald', label: 'Emerald', swatch: '#0F766E', themeColor: '#0F766E' },
  { id: 'ocean', label: 'Ocean', swatch: '#0369A1', themeColor: '#0369A1' },
  { id: 'indigo', label: 'Indigo', swatch: '#4338CA', themeColor: '#4338CA' },
  { id: 'sunset', label: 'Sunset', swatch: '#C2410C', themeColor: '#C2410C' },
  { id: 'rose', label: 'Rose', swatch: '#BE123C', themeColor: '#BE123C' },
  { id: 'slate', label: 'Slate', swatch: '#334155', themeColor: '#334155' },
];

export const ACCENT_THEME_MAP: Record<AccentTheme, AccentThemeMeta> = ACCENT_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AccentTheme, AccentThemeMeta>,
);

export const VALID_ACCENT_THEMES = new Set<AccentTheme>(ACCENT_THEMES.map((t) => t.id));

export interface CustomCategoryIconOption {
  id: string;
  label: string;
  emoji: string;
  icon: LucideIcon;
}

export const CUSTOM_CATEGORY_ICONS: CustomCategoryIconOption[] = [
  { id: 'utensils_crossed', label: 'Dining', emoji: '🍽️', icon: UtensilsCrossed },
  { id: 'coffee', label: 'Coffee', emoji: '☕', icon: Coffee },
  { id: 'shopping_cart', label: 'Cart', emoji: '🛒', icon: ShoppingCart },
  { id: 'shopping_bag', label: 'Shopping', emoji: '🛍️', icon: ShoppingBag },
  { id: 'fuel', label: 'Fuel', emoji: '⛽', icon: Fuel },
  { id: 'car', label: 'Car', emoji: '🚗', icon: Car },
  { id: 'bus', label: 'Bus', emoji: '🚌', icon: Bus },
  { id: 'bike', label: 'Bike', emoji: '🏍️', icon: Bike },
  { id: 'plane', label: 'Flight', emoji: '✈️', icon: Plane },
  { id: 'home', label: 'Home', emoji: '🏠', icon: Home },
  { id: 'wrench', label: 'Repair', emoji: '🔧', icon: Wrench },
  { id: 'smartphone', label: 'Phone', emoji: '📱', icon: Smartphone },
  { id: 'zap', label: 'Electricity', emoji: '⚡', icon: Zap },
  { id: 'wifi', label: 'Internet', emoji: '📶', icon: Wifi },
  { id: 'gamepad', label: 'Gaming', emoji: '🎮', icon: Gamepad2 },
  { id: 'music', label: 'Music', emoji: '🎧', icon: Music },
  { id: 'dumbbell', label: 'Fitness', emoji: '🏋️', icon: Dumbbell },
  { id: 'heart', label: 'Love', emoji: '❤️', icon: Heart },
  { id: 'heart_pulse', label: 'Health', emoji: '🩺', icon: HeartPulse },
  { id: 'book', label: 'Study', emoji: '📚', icon: BookOpen },
  { id: 'briefcase', label: 'Work', emoji: '💼', icon: Briefcase },
  { id: 'piggy_bank', label: 'Savings', emoji: '🐷', icon: PiggyBank },
  { id: 'trending_up', label: 'Invest', emoji: '📈', icon: TrendingUp },
  { id: 'sparkles', label: 'Lifestyle', emoji: '✨', icon: Sparkles },
  { id: 'gift', label: 'Gift', emoji: '🎁', icon: Gift },
  { id: 'shield', label: 'Insurance', emoji: '🛡️', icon: ShieldCheck },
  { id: 'wallet', label: 'Wallet', emoji: '👛', icon: Wallet },
  { id: 'star', label: 'Favorite', emoji: '⭐', icon: Star },
  { id: 'tag', label: 'Tag', emoji: '🏷️', icon: Tag },
];

export const CUSTOM_CATEGORY_ICON_MAP: Record<string, LucideIcon> =
  CUSTOM_CATEGORY_ICONS.reduce(
    (acc, item) => {
      acc[item.id] = item.icon;
      return acc;
    },
    {} as Record<string, LucideIcon>,
  );

export const CUSTOM_CATEGORY_EMOJI_MAP: Record<string, string> =
  CUSTOM_CATEGORY_ICONS.reduce(
    (acc, item) => {
      acc[item.id] = item.emoji;
      return acc;
    },
    {} as Record<string, string>,
  );

export interface CustomCategoryColorOption {
  id: string;
  label: string;
  swatch: string;
  iconBg: string;
  iconColor: string;
  barColor: string;
}

export const CUSTOM_CATEGORY_COLORS: CustomCategoryColorOption[] = [
  {
    id: 'teal',
    label: 'Teal',
    swatch: '#0F766E',
    iconBg: 'bg-gradient-to-br from-teal-50 to-cyan-100/85 dark:from-teal-500/22 dark:to-cyan-500/12',
    iconColor: 'text-teal-700 dark:text-teal-400',
    barColor: 'bg-teal-600 dark:bg-teal-400',
  },
  {
    id: 'blue',
    label: 'Blue',
    swatch: '#2563EB',
    iconBg: 'bg-gradient-to-br from-blue-50 to-sky-100/90 dark:from-blue-500/22 dark:to-sky-500/12',
    iconColor: 'text-blue-600 dark:text-blue-400',
    barColor: 'bg-blue-500 dark:bg-blue-400',
  },
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#4F46E5',
    iconBg: 'bg-gradient-to-br from-indigo-50 to-violet-100/85 dark:from-indigo-500/22 dark:to-violet-500/12',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    barColor: 'bg-indigo-500 dark:bg-indigo-400',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: '#7C3AED',
    iconBg: 'bg-gradient-to-br from-violet-50 to-purple-100/90 dark:from-violet-500/22 dark:to-purple-500/12',
    iconColor: 'text-violet-600 dark:text-violet-400',
    barColor: 'bg-violet-500 dark:bg-violet-400',
  },
  {
    id: 'pink',
    label: 'Pink',
    swatch: '#DB2777',
    iconBg: 'bg-gradient-to-br from-pink-50 to-fuchsia-100/85 dark:from-pink-500/22 dark:to-fuchsia-500/12',
    iconColor: 'text-pink-600 dark:text-pink-400',
    barColor: 'bg-pink-500 dark:bg-pink-400',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#E11D48',
    iconBg: 'bg-gradient-to-br from-rose-50 to-pink-100/90 dark:from-rose-500/22 dark:to-pink-500/12',
    iconColor: 'text-rose-600 dark:text-rose-400',
    barColor: 'bg-rose-500 dark:bg-rose-400',
  },
  {
    id: 'orange',
    label: 'Orange',
    swatch: '#EA580C',
    iconBg: 'bg-gradient-to-br from-orange-50 to-amber-100/90 dark:from-orange-500/22 dark:to-amber-500/12',
    iconColor: 'text-orange-600 dark:text-orange-400',
    barColor: 'bg-orange-500 dark:bg-orange-400',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#D97706',
    iconBg: 'bg-gradient-to-br from-amber-50 to-yellow-100/90 dark:from-amber-500/22 dark:to-yellow-500/12',
    iconColor: 'text-amber-600 dark:text-amber-400',
    barColor: 'bg-amber-500 dark:bg-amber-400',
  },
  {
    id: 'emerald',
    label: 'Green',
    swatch: '#059669',
    iconBg: 'bg-gradient-to-br from-emerald-50 to-green-100/90 dark:from-emerald-500/22 dark:to-green-500/12',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    barColor: 'bg-emerald-500 dark:bg-emerald-400',
  },
  {
    id: 'slate',
    label: 'Slate',
    swatch: '#475569',
    iconBg: 'bg-gradient-to-br from-slate-100 to-slate-200/85 dark:from-slate-600/35 dark:to-slate-700/30',
    iconColor: 'text-slate-600 dark:text-slate-300',
    barColor: 'bg-slate-500 dark:bg-slate-400',
  },
];

export const CUSTOM_CATEGORY_COLOR_MAP: Record<string, CustomCategoryColorOption> =
  CUSTOM_CATEGORY_COLORS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<string, CustomCategoryColorOption>,
  );

const DEFAULT_CATEGORY_BAR_COLORS: Record<string, string> = {
  food: 'bg-orange-500 dark:bg-orange-400',
  groceries: 'bg-lime-600 dark:bg-lime-400',
  travel: 'bg-sky-500 dark:bg-sky-400',
  fuel: 'bg-amber-600 dark:bg-amber-400',
  car_wash: 'bg-cyan-500 dark:bg-cyan-400',
  vehicle_service: 'bg-slate-600 dark:bg-slate-400',
  shopping: 'bg-pink-500 dark:bg-pink-400',
  bills: 'bg-amber-500 dark:bg-amber-400',
  mobile_recharge: 'bg-violet-500 dark:bg-violet-400',
  electricity: 'bg-yellow-500 dark:bg-yellow-400',
  internet: 'bg-sky-600 dark:bg-sky-400',
  gas: 'bg-orange-600 dark:bg-orange-400',
  water_bill: 'bg-blue-500 dark:bg-blue-400',
  rent: 'bg-indigo-500 dark:bg-indigo-400',
  home_care: 'bg-indigo-600 dark:bg-indigo-400',
  emi: 'bg-rose-600 dark:bg-rose-400',
  subscription: 'bg-purple-500 dark:bg-purple-400',
  health: 'bg-rose-500 dark:bg-rose-400',
  personal_care: 'bg-fuchsia-500 dark:bg-fuchsia-400',
  entertainment: 'bg-violet-600 dark:bg-violet-400',
  education: 'bg-teal-600 dark:bg-teal-400',
  gifts: 'bg-pink-600 dark:bg-pink-400',
  pets: 'bg-amber-500 dark:bg-amber-400',
  other: 'bg-slate-500 dark:bg-slate-400',
  lending: 'bg-amber-500 dark:bg-amber-400',
};

export const SYSTEM_FALLBACK_CATEGORIES = new Set<string>(['other', 'other_income']);

export const DEFAULT_CATEGORY_ICON_KEYS: Record<string, string> = {
  food: 'utensils_crossed',
  groceries: 'shopping_cart',
  travel: 'car',
  fuel: 'fuel',
  car_wash: 'sparkles',
  vehicle_service: 'wrench',
  shopping: 'shopping_bag',
  bills: 'tag',
  mobile_recharge: 'smartphone',
  electricity: 'zap',
  internet: 'wifi',
  gas: 'home',
  water_bill: 'home',
  rent: 'home',
  home_care: 'wrench',
  emi: 'wallet',
  subscription: 'star',
  health: 'heart_pulse',
  personal_care: 'sparkles',
  entertainment: 'gamepad',
  education: 'book',
  gifts: 'gift',
  pets: 'heart',
  other: 'tag',
  salary: 'briefcase',
  business: 'briefcase',
  freelance: 'briefcase',
  gift: 'gift',
  refund: 'wallet',
  interest: 'trending_up',
  other_income: 'piggy_bank',
};

export const DEFAULT_CATEGORY_COLOR_KEYS: Record<string, string> = {
  food: 'orange',
  groceries: 'emerald',
  travel: 'blue',
  fuel: 'amber',
  car_wash: 'blue',
  vehicle_service: 'slate',
  shopping: 'pink',
  bills: 'amber',
  mobile_recharge: 'violet',
  electricity: 'amber',
  internet: 'blue',
  gas: 'orange',
  water_bill: 'blue',
  rent: 'indigo',
  home_care: 'indigo',
  emi: 'rose',
  subscription: 'violet',
  health: 'rose',
  personal_care: 'pink',
  entertainment: 'violet',
  education: 'teal',
  gifts: 'pink',
  pets: 'amber',
  other: 'slate',
  salary: 'emerald',
  business: 'emerald',
  freelance: 'teal',
  gift: 'amber',
  refund: 'blue',
  interest: 'indigo',
  other_income: 'slate',
};

let customCategoryRegistry: Map<string, CustomCategory> = new Map();
let categoryOverrideRegistry: Map<string, CategoryOverride> = new Map();
let expenseCategoryOrderRegistry: string[] = [];
let incomeCategoryOrderRegistry: string[] = [];

export function registerCustomCategories(list: CustomCategory[]): void {
  customCategoryRegistry = new Map(list.map((c) => [c.id, c]));
}

export function registerCategoryOverrides(list: CategoryOverride[]): void {
  categoryOverrideRegistry = new Map(list.map((o) => [o.id, o]));
}

export function registerCategoryOrders(expenseOrder?: string[], incomeOrder?: string[]): void {
  expenseCategoryOrderRegistry = Array.isArray(expenseOrder) ? expenseOrder : [];
  incomeCategoryOrderRegistry = Array.isArray(incomeOrder) ? incomeOrder : [];
}

export function registerCategoryConfig(
  customList: CustomCategory[],
  overrides: CategoryOverride[],
  expenseOrder?: string[],
  incomeOrder?: string[],
): void {
  registerCustomCategories(customList);
  registerCategoryOverrides(overrides);
  if (expenseOrder !== undefined || incomeOrder !== undefined) {
    registerCategoryOrders(expenseOrder, incomeOrder);
  }
}

export function sortCategoriesByOrder<T extends { id: string }>(
  items: T[],
  order?: string[],
): T[] {
  if (!order || order.length === 0) return items;
  const rankMap = new Map<string, number>();
  order.forEach((id, idx) => {
    if (!rankMap.has(id)) rankMap.set(id, idx);
  });
  return [...items].sort((a, b) => {
    const ra = rankMap.get(a.id);
    const rb = rankMap.get(b.id);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return 0;
  });
}

export function customCategoryToMeta(custom: CustomCategory): CategoryMeta<string> {
  const icon = CUSTOM_CATEGORY_ICON_MAP[custom.icon] ?? Tag;
  const emoji = CUSTOM_CATEGORY_EMOJI_MAP[custom.icon] ?? '🏷️';
  const colorMeta = CUSTOM_CATEGORY_COLOR_MAP[custom.color] ?? CUSTOM_CATEGORY_COLORS[0];
  return {
    id: custom.id,
    label: custom.label,
    emoji,
    icon,
    iconBg: colorMeta.iconBg,
    iconColor: colorMeta.iconColor,
  };
}

function applyCategoryOverride<T extends string>(base: CategoryMeta<T>): CategoryMeta<T> {
  const ov = categoryOverrideRegistry.get(base.id);
  if (!ov) return base;
  const nextIcon = ov.icon && CUSTOM_CATEGORY_ICON_MAP[ov.icon] ? CUSTOM_CATEGORY_ICON_MAP[ov.icon] : base.icon;
  const nextEmoji = ov.icon && CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] ? CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] : base.emoji;
  const colorMeta = ov.color ? CUSTOM_CATEGORY_COLOR_MAP[ov.color] : undefined;
  return {
    ...base,
    label: ov.label?.trim() ? ov.label.trim() : base.label,
    emoji: nextEmoji,
    icon: nextIcon,
    iconBg: colorMeta ? colorMeta.iconBg : base.iconBg,
    iconColor: colorMeta ? colorMeta.iconColor : base.iconColor,
  };
}

export function isBuiltInCategoryHidden(id: string): boolean {
  if (SYSTEM_FALLBACK_CATEGORIES.has(id)) return false;
  return categoryOverrideRegistry.get(id)?.hidden === true;
}

export function getCustomCategoriesByKind(kind: 'expense' | 'income'): CategoryMeta<string>[] {
  const list: CategoryMeta<string>[] = [];
  for (const c of customCategoryRegistry.values()) {
    if (c.kind === kind) list.push(customCategoryToMeta(c));
  }
  return list;
}

export function getAllExpenseCategories(
  customList?: CustomCategory[],
  overridesList?: CategoryOverride[],
  includeHidden = false,
  order?: string[],
): CategoryMeta<string>[] {
  const overrideMap = overridesList
    ? new Map(overridesList.map((o) => [o.id, o]))
    : categoryOverrideRegistry;

  const extras = customList
    ? customList.filter((c) => c.kind === 'expense').map(customCategoryToMeta)
    : getCustomCategoriesByKind('expense');

  const resolveItem = (item: CategoryMeta<CategoryId>): CategoryMeta<string> => {
    const ov = overrideMap.get(item.id);
    if (!ov) return item;
    const colorMeta = ov.color ? CUSTOM_CATEGORY_COLOR_MAP[ov.color] : undefined;
    return {
      ...item,
      label: ov.label?.trim() ? ov.label.trim() : item.label,
      emoji: ov.icon && CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] ? CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] : item.emoji,
      icon: ov.icon && CUSTOM_CATEGORY_ICON_MAP[ov.icon] ? CUSTOM_CATEGORY_ICON_MAP[ov.icon] : item.icon,
      iconBg: colorMeta ? colorMeta.iconBg : item.iconBg,
      iconColor: colorMeta ? colorMeta.iconColor : item.iconColor,
    };
  };

  const other = resolveItem(CATEGORY_MAP.other);
  const visibleBuiltIns = CATEGORIES.filter(
    (c) =>
      c.id !== 'other' &&
      (includeHidden || SYSTEM_FALLBACK_CATEGORIES.has(c.id) || overrideMap.get(c.id)?.hidden !== true),
  ).map(resolveItem);

  const combined = [...visibleBuiltIns, ...extras, other];
  return sortCategoriesByOrder(combined, order ?? expenseCategoryOrderRegistry);
}

export function getAllIncomeCategories(
  customList?: CustomCategory[],
  overridesList?: CategoryOverride[],
  includeHidden = false,
  order?: string[],
): CategoryMeta<string>[] {
  const overrideMap = overridesList
    ? new Map(overridesList.map((o) => [o.id, o]))
    : categoryOverrideRegistry;

  const extras = customList
    ? customList.filter((c) => c.kind === 'income').map(customCategoryToMeta)
    : getCustomCategoriesByKind('income');

  const resolveItem = (item: CategoryMeta<IncomeCategoryId>): CategoryMeta<string> => {
    const ov = overrideMap.get(item.id);
    if (!ov) return item;
    const colorMeta = ov.color ? CUSTOM_CATEGORY_COLOR_MAP[ov.color] : undefined;
    return {
      ...item,
      label: ov.label?.trim() ? ov.label.trim() : item.label,
      emoji: ov.icon && CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] ? CUSTOM_CATEGORY_EMOJI_MAP[ov.icon] : item.emoji,
      icon: ov.icon && CUSTOM_CATEGORY_ICON_MAP[ov.icon] ? CUSTOM_CATEGORY_ICON_MAP[ov.icon] : item.icon,
      iconBg: colorMeta ? colorMeta.iconBg : item.iconBg,
      iconColor: colorMeta ? colorMeta.iconColor : item.iconColor,
    };
  };

  const other = resolveItem(INCOME_CATEGORY_MAP.other_income);
  const visibleBuiltIns = INCOME_CATEGORIES.filter(
    (c) =>
      c.id !== 'other_income' &&
      (includeHidden || SYSTEM_FALLBACK_CATEGORIES.has(c.id) || overrideMap.get(c.id)?.hidden !== true),
  ).map(resolveItem);

  const combined = [...visibleBuiltIns, ...extras, other];
  return sortCategoriesByOrder(combined, order ?? incomeCategoryOrderRegistry);
}

export function getTransactionCategoryMeta(
  category: TransactionCategoryId,
): CategoryMeta<TransactionCategoryId> {
  if (category in ALL_CATEGORY_MAP) {
    return applyCategoryOverride(ALL_CATEGORY_MAP[category]);
  }
  const custom = customCategoryRegistry.get(category);
  if (custom) {
    return customCategoryToMeta(custom) as CategoryMeta<TransactionCategoryId>;
  }
  return applyCategoryOverride(CATEGORY_MAP.other);
}

export function getCategoryBarColor(category: TransactionCategoryId): string {
  const ov = categoryOverrideRegistry.get(category);
  if (ov?.color) {
    const ovColorMeta = CUSTOM_CATEGORY_COLOR_MAP[ov.color];
    if (ovColorMeta) return ovColorMeta.barColor;
  }
  if (category in DEFAULT_CATEGORY_BAR_COLORS) {
    return DEFAULT_CATEGORY_BAR_COLORS[category];
  }
  const custom = customCategoryRegistry.get(category);
  if (custom) {
    const colorMeta = CUSTOM_CATEGORY_COLOR_MAP[custom.color];
    if (colorMeta) return colorMeta.barColor;
  }
  return 'bg-teal-600 dark:bg-teal-400';
}

export const VALID_CATEGORY_IDS = new Set<CategoryId>(CATEGORIES.map((c) => c.id));
export const VALID_INCOME_CATEGORY_IDS = new Set<IncomeCategoryId>(
  INCOME_CATEGORIES.map((c) => c.id),
);
export const VALID_ALL_CATEGORY_IDS = new Set<string>([
  ...CATEGORIES.map((c) => c.id),
  ...INCOME_CATEGORIES.map((c) => c.id),
  'transfer',
  'lending',
]);

export function isValidCustomCategoryId(id: string): boolean {
  return id.startsWith('custom_') && id.length > 7 && id.length <= 80;
}

export interface AccountColorOption {
  id: string;
  label: string;
  swatch: string;
  iconBg: string;
  cardFrom: string;
  cardTo: string;
  ringClass: string;
}

export const ACCOUNT_COLORS: AccountColorOption[] = [
  {
    id: 'indigo',
    label: 'Indigo',
    swatch: '#4F46E5',
    iconBg: 'bg-gradient-to-br from-indigo-50 to-violet-100/90 dark:from-indigo-500/24 dark:to-violet-500/14',
    cardFrom: '#4F46E5',
    cardTo: '#312E81',
    ringClass: 'ring-indigo-500/30',
  },
  {
    id: 'violet',
    label: 'Violet',
    swatch: '#7C3AED',
    iconBg: 'bg-gradient-to-br from-violet-50 to-purple-100/90 dark:from-violet-500/24 dark:to-purple-500/14',
    cardFrom: '#7C3AED',
    cardTo: '#4C1D95',
    ringClass: 'ring-violet-500/30',
  },
  {
    id: 'teal',
    label: 'Teal',
    swatch: '#0D9488',
    iconBg: 'bg-gradient-to-br from-teal-50 to-cyan-100/90 dark:from-teal-500/24 dark:to-cyan-500/14',
    cardFrom: '#0D9488',
    cardTo: '#115E59',
    ringClass: 'ring-teal-500/30',
  },
  {
    id: 'emerald',
    label: 'Green',
    swatch: '#059669',
    iconBg: 'bg-gradient-to-br from-emerald-50 to-green-100/90 dark:from-emerald-500/24 dark:to-green-500/14',
    cardFrom: '#10B981',
    cardTo: '#065F46',
    ringClass: 'ring-emerald-500/30',
  },
  {
    id: 'blue',
    label: 'Blue',
    swatch: '#2563EB',
    iconBg: 'bg-gradient-to-br from-blue-50 to-sky-100/90 dark:from-blue-500/24 dark:to-sky-500/14',
    cardFrom: '#2563EB',
    cardTo: '#1E3A8A',
    ringClass: 'ring-blue-500/30',
  },
  {
    id: 'amber',
    label: 'Gold',
    swatch: '#D97706',
    iconBg: 'bg-gradient-to-br from-amber-50 to-yellow-100/90 dark:from-amber-500/24 dark:to-yellow-500/14',
    cardFrom: '#D97706',
    cardTo: '#92400E',
    ringClass: 'ring-amber-500/30',
  },
  {
    id: 'orange',
    label: 'Sunset',
    swatch: '#EA580C',
    iconBg: 'bg-gradient-to-br from-orange-50 to-amber-100/90 dark:from-orange-500/24 dark:to-amber-500/14',
    cardFrom: '#EA580C',
    cardTo: '#9A3412',
    ringClass: 'ring-orange-500/30',
  },
  {
    id: 'rose',
    label: 'Rose',
    swatch: '#E11D48',
    iconBg: 'bg-gradient-to-br from-rose-50 to-pink-100/90 dark:from-rose-500/24 dark:to-pink-500/14',
    cardFrom: '#E11D48',
    cardTo: '#881337',
    ringClass: 'ring-rose-500/30',
  },
  {
    id: 'pink',
    label: 'Pink',
    swatch: '#DB2777',
    iconBg: 'bg-gradient-to-br from-pink-50 to-fuchsia-100/90 dark:from-pink-500/24 dark:to-fuchsia-500/14',
    cardFrom: '#DB2777',
    cardTo: '#831843',
    ringClass: 'ring-pink-500/30',
  },
  {
    id: 'slate',
    label: 'Graphite',
    swatch: '#334155',
    iconBg: 'bg-gradient-to-br from-slate-100 to-slate-200/85 dark:from-slate-600/35 dark:to-slate-700/30',
    cardFrom: '#475569',
    cardTo: '#0F172A',
    ringClass: 'ring-slate-500/30',
  },
];

export const ACCOUNT_COLOR_MAP: Record<string, AccountColorOption> = ACCOUNT_COLORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, AccountColorOption>,
);

export const ACCOUNT_EMOJI_OPTIONS: { emoji: string; label: string }[] = [
  { emoji: '🏦', label: 'Bank' },
  { emoji: '📱', label: 'Phone / UPI' },
  { emoji: '💵', label: 'Cash' },
  { emoji: '💳', label: 'Card' },
  { emoji: '👛', label: 'Wallet' },
  { emoji: '🪙', label: 'Coins' },
  { emoji: '💰', label: 'Savings Bag' },
  { emoji: '🐷', label: 'Piggy Bank' },
  { emoji: '💎', label: 'Premium' },
  { emoji: '🏧', label: 'ATM' },
  { emoji: '🏠', label: 'Home' },
  { emoji: '🚗', label: 'Car' },
  { emoji: '✈️', label: 'Travel' },
  { emoji: '🛍️', label: 'Shopping' },
  { emoji: '🛡️', label: 'Reserve' },
  { emoji: '🎯', label: 'Goal' },
  { emoji: '⭐', label: 'Primary' },
  { emoji: '🧾', label: 'Bills' },
];

export interface AccountTypeMeta {
  id: AccountType;
  label: string;
  shortLabel: string;
  emoji: string;
  defaultColor: string;
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
}

export const ACCOUNT_TYPES: AccountTypeMeta[] = [
  {
    id: 'bank',
    label: 'Bank Account',
    shortLabel: 'Bank',
    emoji: '🏦',
    defaultColor: 'indigo',
    icon: Landmark,
    iconBg: 'bg-gradient-to-br from-indigo-50 to-violet-100/90 dark:from-indigo-500/24 dark:to-violet-500/14',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  {
    id: 'upi',
    label: 'UPI / Wallet',
    shortLabel: 'UPI',
    emoji: '📱',
    defaultColor: 'violet',
    icon: Smartphone,
    iconBg: 'bg-gradient-to-br from-violet-50 to-purple-100/90 dark:from-violet-500/24 dark:to-purple-500/14',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  {
    id: 'cash',
    label: 'Cash',
    shortLabel: 'Cash',
    emoji: '💵',
    defaultColor: 'emerald',
    icon: Banknote,
    iconBg: 'bg-gradient-to-br from-emerald-50 to-green-100/90 dark:from-emerald-500/24 dark:to-green-500/14',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    id: 'card',
    label: 'Card',
    shortLabel: 'Card',
    emoji: '💳',
    defaultColor: 'amber',
    icon: CreditCard,
    iconBg: 'bg-gradient-to-br from-amber-50 to-yellow-100/90 dark:from-amber-500/24 dark:to-yellow-500/14',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
  {
    id: 'other',
    label: 'Other',
    shortLabel: 'Other',
    emoji: '👛',
    defaultColor: 'slate',
    icon: Wallet,
    iconBg: 'bg-gradient-to-br from-slate-100 to-slate-200/85 dark:from-slate-600/35 dark:to-slate-700/30',
    iconColor: 'text-slate-600 dark:text-slate-300',
  },
];

export const ACCOUNT_TYPE_MAP: Record<AccountType, AccountTypeMeta> = ACCOUNT_TYPES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AccountType, AccountTypeMeta>,
);

export const VALID_ACCOUNT_TYPES = new Set<AccountType>(ACCOUNT_TYPES.map((t) => t.id));

export function getAccountAppearance(account: {
  type: AccountType;
  color?: string;
  emoji?: string;
}): {
  typeMeta: AccountTypeMeta;
  colorOption: AccountColorOption;
  emoji: string;
} {
  const typeMeta = ACCOUNT_TYPE_MAP[account.type] ?? ACCOUNT_TYPE_MAP.other;
  const colorOption =
    (account.color && ACCOUNT_COLOR_MAP[account.color]) ||
    ACCOUNT_COLOR_MAP[typeMeta.defaultColor] ||
    ACCOUNT_COLORS[0];
  const emoji = account.emoji?.trim() ? account.emoji.trim() : typeMeta.emoji;
  return { typeMeta, colorOption, emoji };
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹ INR)', locale: 'en-IN' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($ USD)', locale: 'en-US' },
  { code: 'EUR', symbol: '€', label: 'Euro (€ EUR)', locale: 'en-IE' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£ GBP)', locale: 'en-GB' },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyMeta> = CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyMeta>,
);
