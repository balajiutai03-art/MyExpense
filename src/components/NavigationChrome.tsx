import { useMemo, useState } from 'react';
import {
  Home,
  ReceiptText,
  BarChart3,
  Wallet,
  DatabaseBackup,
  Info,
  Plus,
  Menu,
  X,
  ArrowLeft,
  Bell,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  SunMoon,
  Check,
  LayoutGrid,
  SlidersHorizontal,
  PiggyBank,
  CalendarDays,
  Briefcase,
  RefreshCw,
  Tags,
  Bot,
  Mic,
  FlaskConical,
  HandCoins,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  ACCENT_THEMES,
  ACCOUNT_TYPE_MAP,
  APP_NAME,
  APP_VERSION,
} from '../constants/categories';
import { calculateAccountBalances, formatPrivateBalance } from '../lib/format';
import type {
  AccentTheme,
  Account,
  AppRoute,
  AppSettings,
  ThemeMode,
  Transaction,
} from '../types/expense';
import { AppLogo } from './AppLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarItem {
  route: AppRoute;
  label: string;
  icon: typeof Home;
}

const PRIMARY_SIDEBAR_ITEMS: SidebarItem[] = [
  { route: 'home', label: 'Home', icon: Home },
  { route: 'assistant', label: 'AI Assistant', icon: Bot },
  { route: 'transactions', label: 'Transactions', icon: ReceiptText },
  { route: 'statistics', label: 'Statistics', icon: BarChart3 },
];

const PLANNING_SIDEBAR_ITEMS: SidebarItem[] = [
  { route: 'budget', label: 'Budget', icon: PiggyBank },
  { route: 'udhaar', label: 'Lending', icon: HandCoins },
  { route: 'calendar', label: 'Money Calendar', icon: CalendarDays },
  { route: 'labs', label: 'Feature Lab (Demo)', icon: FlaskConical },
];

const MANAGEMENT_SIDEBAR_ITEMS: SidebarItem[] = [
  { route: 'accounts', label: 'My Accounts', icon: Wallet },
  { route: 'categories', label: 'Categories', icon: Tags },
  { route: 'job_profile', label: 'Job Profile', icon: Briefcase },
  { route: 'widget', label: 'Home Widget', icon: LayoutGrid },
];

const BOTTOM_SIDEBAR_ITEMS: SidebarItem[] = [
  { route: 'configuration', label: 'Configuration', icon: SlidersHorizontal },
  { route: 'backup', label: 'Backup & Restore', icon: DatabaseBackup },
  { route: 'updates', label: 'Check Updates', icon: RefreshCw },
  { route: 'about', label: 'About App', icon: Info },
];

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

interface AccountsSummaryCardProps {
  accounts: Account[];
  transactions: Transaction[];
  currency: AppSettings['currency'];
  privacyHidden?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  onTogglePrivacy?: () => void;
  onViewAccountTransactions: (accountId: string) => void;
  onManageAccounts: () => void;
}

function AccountsSummaryCard({
  accounts,
  transactions,
  currency,
  privacyHidden = false,
  privacyMaskStyle = 'dots',
  onTogglePrivacy,
  onViewAccountTransactions,
  onManageAccounts,
}: AccountsSummaryCardProps) {
  const [open, setOpen] = useState(false);
  const useBlur = privacyHidden && privacyMaskStyle === 'blur';
  const formatAccountBal = (amount: number) =>
    formatPrivateBalance(amount, currency, privacyHidden, privacyMaskStyle);

  const balances = useMemo(
    () => calculateAccountBalances(accounts, transactions),
    [accounts, transactions],
  );

  const totalBalance = useMemo(() => {
    let sum = 0;
    for (const v of balances.values()) sum += v;
    return sum;
  }, [balances]);

  return (
    <div className="px-3 pt-3 pb-2.5 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
      <div className="w-full min-h-[54px] px-2.5 rounded-2xl bg-slate-50/90 dark:bg-[#181D26] border border-slate-200/80 dark:border-slate-800/90 flex items-center justify-between gap-1.5">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label="View account balances"
          className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2 px-0.5 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <span className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-teal-700 dark:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Wallet className="w-4 h-4" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 text-left">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-400 dark:text-slate-500 leading-none mb-1">
                Total Balance
              </span>
              <span
                className={`block text-[15px] font-bold text-slate-900 dark:text-white truncate tabular-nums leading-tight transition-[filter] duration-200 ${
                  useBlur ? 'privacy-blur-amount' : ''
                }`}
              >
                {formatAccountBal(totalBalance)}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180 text-teal-700 dark:text-teal-400' : ''
            }`}
          />
        </button>

        {onTogglePrivacy && (
          <button
            type="button"
            onClick={onTogglePrivacy}
            aria-label={privacyHidden ? 'Show account balances' : 'Hide account balances'}
            title={privacyHidden ? 'Show account balances' : 'Hide account balances'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              privacyHidden
                ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800'
            }`}
          >
            {privacyHidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0 mt-0'
        }`}
        aria-hidden={!open}
      >
        <div className="overflow-hidden">
          <div className="py-1 space-y-0.5">
            {accounts.map((account) => {
              const typeMeta = ACCOUNT_TYPE_MAP[account.type] ?? ACCOUNT_TYPE_MAP.other;
              const Icon = typeMeta.icon;
              const bal = balances.get(account.id) ?? 0;
              return (
                <button
                  key={account.id}
                  type="button"
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    setOpen(false);
                    onViewAccountTransactions(account.id);
                  }}
                  className="w-full min-h-[40px] px-2.5 rounded-xl flex items-center justify-between gap-2 text-[13px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className={`w-6 h-6 rounded-lg ${typeMeta.iconBg} ${typeMeta.iconColor} flex items-center justify-center shrink-0`}>
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <span className="truncate">{account.name}</span>
                  </span>
                  <span
                    className={`text-xs font-bold tabular-nums shrink-0 transition-[filter] duration-200 ${
                      bal < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-slate-900 dark:text-white'
                    } ${useBlur ? 'privacy-blur-amount' : ''}`}
                  >
                    {formatAccountBal(bal)}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                setOpen(false);
                onManageAccounts();
              }}
              className="w-full min-h-[36px] px-2.5 mt-0.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50/70 dark:hover:bg-teal-500/10 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Manage Accounts</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface AppearanceDropdownProps {
  expanded: boolean;
  onToggle: () => void;
  theme: ThemeMode;
  accentTheme: AccentTheme;
  onSelectTheme: (theme: ThemeMode) => void;
  onSelectAccent: (accent: AccentTheme) => void;
  compact?: boolean;
}

function AppearanceDropdown({
  expanded,
  onToggle,
  theme,
  accentTheme,
  onSelectTheme,
  onSelectAccent,
  compact = false,
}: AppearanceDropdownProps) {
  const activeLabel = THEME_OPTIONS.find((opt) => opt.value === theme)?.label ?? 'Light';
  const activeAccentMeta =
    ACCENT_THEMES.find((item) => item.id === accentTheme) ?? ACCENT_THEMES[0];

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={`w-full ${compact ? 'h-11' : 'min-h-[48px]'} px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
          expanded
            ? 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-white font-semibold'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        }`}
      >
        <span className="flex items-center gap-3.5 min-w-0">
          <SunMoon
            className={`${compact ? 'w-[18px] h-[18px]' : 'w-[19px] h-[19px]'} shrink-0 ${
              expanded
                ? 'text-teal-700 dark:text-teal-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          />
          <span className="truncate">Appearance</span>
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-black/10 dark:ring-white/20"
            style={{ backgroundColor: activeAccentMeta.swatch }}
            aria-hidden="true"
          />
          <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
            {activeLabel}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
              expanded ? 'rotate-180 text-teal-700 dark:text-teal-400' : ''
            }`}
          />
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
        aria-hidden={!expanded}
      >
        <div className="overflow-hidden">
          <div className="pl-3 pr-1 py-1.5 space-y-2 border-l border-slate-200/80 dark:border-slate-800 ml-5">
            <div
              role="radiogroup"
              aria-label="Appearance mode"
              className="space-y-0.5"
            >
              {THEME_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    tabIndex={expanded ? 0 : -1}
                    onClick={() => onSelectTheme(option.value)}
                    className={`w-full min-h-[38px] px-3 rounded-xl flex items-center justify-between gap-2.5 text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-teal-700 dark:text-teal-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      />
                      <span>{option.label}</span>
                    </span>
                    {active && (
                      <Check className="w-4 h-4 shrink-0 text-teal-700 dark:text-teal-400" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 px-2">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500">
                  Color Theme
                </span>
                <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  {activeAccentMeta.label}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Color theme"
                className="grid grid-cols-6 gap-1.5"
              >
                {ACCENT_THEMES.map((item) => {
                  const selected = accentTheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={`${item.label} theme`}
                      title={item.label}
                      tabIndex={expanded ? 0 : -1}
                      onClick={() => onSelectAccent(item.id)}
                      className={`h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer active:scale-92 ${
                        selected
                          ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#11151B] ring-slate-900 dark:ring-white scale-[1.03]'
                          : 'hover:scale-105 opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: item.swatch }}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface MobileTopBarProps {
  title: string;
  showBack?: boolean;
  hasUnreadNotifications?: boolean;
  activeRoute?: AppRoute;
  onBack?: () => void;
  onOpenDrawer: () => void;
  onOpenNotifications: () => void;
  onOpenAssistant: () => void;
}

export function MobileTopBar({
  title,
  showBack = false,
  hasUnreadNotifications = false,
  activeRoute,
  onBack,
  onOpenDrawer,
  onOpenNotifications,
  onOpenAssistant,
}: MobileTopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-15 px-3 lg:px-6 bg-white/88 dark:bg-[#11151B]/88 backdrop-blur-xl border-b border-slate-200/75 dark:border-slate-800/75 grid grid-cols-[88px_1fr_88px] items-center gap-1 pt-safe">
      <div className="flex items-center justify-start">
        {showBack && onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenDrawer}
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 min-w-0">
        <AppLogo size="sm" />
        <h1 className="font-display text-[17px] font-bold tracking-[-0.015em] text-slate-900 dark:text-white truncate whitespace-nowrap">
          {title}
        </h1>
      </div>

      <div className="flex items-center justify-end gap-0.5">
        <button
          type="button"
          onClick={onOpenAssistant}
          className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center active:scale-95 transition-all cursor-pointer ${
            activeRoute === 'assistant'
              ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          aria-label="Open AI Voice Assistant"
          title="AI Voice Assistant"
        >
          <Mic className="w-[19px] h-[19px]" />
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          {hasUnreadNotifications && (
            <span
              className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-teal-600 dark:bg-teal-400 ring-2 ring-white dark:ring-[#11151B]"
              aria-hidden="true"
            />
          )}
        </button>
      </div>
    </header>
  );
}

interface SidebarDrawerProps {
  open: boolean;
  activeRoute: AppRoute;
  accounts: Account[];
  transactions: Transaction[];
  settings: AppSettings;
  privacyHidden?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  onTogglePrivacy?: () => void;
  onViewAccountTransactions: (accountId: string) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function SidebarDrawer({
  open,
  activeRoute,
  accounts,
  transactions,
  settings,
  privacyHidden = false,
  privacyMaskStyle = 'dots',
  onTogglePrivacy,
  onViewAccountTransactions,
  onUpdateSettings,
  onClose,
  onNavigate,
}: SidebarDrawerProps) {
  const [appearanceExpanded, setAppearanceExpanded] = useState(false);

  const renderLink = (item: SidebarItem) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.route;
    return (
      <button
        key={item.route}
        type="button"
        tabIndex={open ? 0 : -1}
        onClick={() => {
          onNavigate(item.route);
          onClose();
        }}
        className={`w-full min-h-[48px] px-3.5 rounded-xl flex items-center gap-3.5 text-sm font-medium transition-colors cursor-pointer ${
          isActive
            ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold'
            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        }`}
      >
        <Icon
          className={`w-[19px] h-[19px] shrink-0 ${
            isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <div
      className={`lg:hidden fixed inset-0 z-50 flex transition-[visibility] duration-300 ${
        open ? 'visible pointer-events-auto delay-0' : 'invisible pointer-events-none delay-300'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!open}
      aria-label="Navigation menu"
    >
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        onClick={onClose}
        className={`fixed inset-0 bg-slate-950/48 backdrop-blur-[2px] transition-opacity duration-300 ease-out cursor-pointer ${
          open ? 'opacity-100' : 'opacity-0'
        }`}
        aria-label="Close navigation menu"
      />

      <aside
        className={`relative z-10 w-[294px] max-w-[86vw] h-full bg-white dark:bg-[#11151B] border-r border-slate-200/80 dark:border-slate-800/80 flex flex-col justify-between shadow-2xl pt-safe pb-safe overflow-hidden transform-gpu will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <AppLogo size="sm" />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {APP_NAME}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] -mr-2 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <AccountsSummaryCard
            accounts={accounts}
            transactions={transactions}
            currency={settings.currency}
            privacyHidden={privacyHidden}
            privacyMaskStyle={privacyMaskStyle}
            onTogglePrivacy={onTogglePrivacy}
            onViewAccountTransactions={(id) => {
              onViewAccountTransactions(id);
              onClose();
            }}
            onManageAccounts={() => {
              onNavigate('accounts');
              onClose();
            }}
          />

          <nav className="p-3 space-y-1 overflow-y-auto flex-1" aria-label="Main drawer navigation">
            {PRIMARY_SIDEBAR_ITEMS.map(renderLink)}

            <div className="pt-3 pb-1 px-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400 dark:text-slate-500">
                Planning
              </p>
            </div>
            {PLANNING_SIDEBAR_ITEMS.map(renderLink)}

            <div className="pt-3 pb-1 px-3.5">
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400 dark:text-slate-500">
                Management
              </p>
            </div>
            {MANAGEMENT_SIDEBAR_ITEMS.map(renderLink)}

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 mt-2 space-y-1">
              <AppearanceDropdown
                expanded={appearanceExpanded}
                onToggle={() => setAppearanceExpanded((prev) => !prev)}
                theme={settings.theme}
                accentTheme={settings.accentTheme ?? 'emerald'}
                onSelectTheme={(theme) => onUpdateSettings({ theme })}
                onSelectAccent={(accentTheme) => onUpdateSettings({ accentTheme })}
              />

              {BOTTOM_SIDEBAR_ITEMS.map(renderLink)}
            </div>
          </nav>
        </div>

        <div className="px-4 py-3.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5 shrink-0">
          <PWAInstallButton onBeforeOpenGuide={onClose} />
          <div className="px-1 text-xs text-slate-500 dark:text-slate-400">
            {APP_NAME} · v{APP_VERSION}
          </div>
        </div>
      </aside>
    </div>
  );
}

interface DesktopSidebarProps {
  activeRoute: AppRoute;
  accounts: Account[];
  transactions: Transaction[];
  settings: AppSettings;
  privacyHidden?: boolean;
  privacyMaskStyle?: 'dots' | 'blur';
  onTogglePrivacy?: () => void;
  onViewAccountTransactions: (accountId: string) => void;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onNavigate: (route: AppRoute) => void;
  onAddExpense: () => void;
}

export function DesktopSidebar({
  activeRoute,
  accounts,
  transactions,
  settings,
  privacyHidden = false,
  privacyMaskStyle = 'dots',
  onTogglePrivacy,
  onViewAccountTransactions,
  onUpdateSettings,
  onNavigate,
  onAddExpense,
}: DesktopSidebarProps) {
  const [appearanceExpanded, setAppearanceExpanded] = useState(false);

  const renderLink = (item: SidebarItem) => {
    const Icon = item.icon;
    const isActive = activeRoute === item.route;
    return (
      <button
        key={item.route}
        type="button"
        onClick={() => onNavigate(item.route)}
        className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
          isActive
            ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 font-semibold'
            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
        }`}
      >
        <Icon
          className={`w-[18px] h-[18px] shrink-0 ${
            isActive ? 'text-teal-700 dark:text-teal-400' : 'text-slate-400 dark:text-slate-500'
          }`}
        />
        <span>{item.label}</span>
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex fixed top-0 left-0 bottom-0 w-64 bg-white dark:bg-[#11151B] border-r border-slate-200/75 dark:border-slate-800/75 flex-col justify-between z-30">
      <div className="flex flex-col min-h-0 flex-1">
        <div className="px-5 h-15 flex items-center gap-3 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
          <AppLogo size="sm" />
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            {APP_NAME}
          </span>
        </div>

        <AccountsSummaryCard
          accounts={accounts}
          transactions={transactions}
          currency={settings.currency}
          privacyHidden={privacyHidden}
          privacyMaskStyle={privacyMaskStyle}
          onTogglePrivacy={onTogglePrivacy}
          onViewAccountTransactions={onViewAccountTransactions}
          onManageAccounts={() => onNavigate('accounts')}
        />

        <nav className="p-3 space-y-1 overflow-y-auto flex-1" aria-label="Sidebar navigation">
          {PRIMARY_SIDEBAR_ITEMS.map(renderLink)}

          <div className="pt-3 pb-1 px-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400 dark:text-slate-500">
              Planning
            </p>
          </div>
          {PLANNING_SIDEBAR_ITEMS.map(renderLink)}

          <div className="pt-3 pb-1 px-3.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400 dark:text-slate-500">
              Management
            </p>
          </div>
          {MANAGEMENT_SIDEBAR_ITEMS.map(renderLink)}

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 mt-2 space-y-1">
            <AppearanceDropdown
              expanded={appearanceExpanded}
              onToggle={() => setAppearanceExpanded((prev) => !prev)}
              theme={settings.theme}
              accentTheme={settings.accentTheme ?? 'emerald'}
              onSelectTheme={(theme) => onUpdateSettings({ theme })}
              onSelectAccent={(accentTheme) => onUpdateSettings({ accentTheme })}
              compact
            />

            {BOTTOM_SIDEBAR_ITEMS.map(renderLink)}
          </div>

          <div className="px-1 pt-2.5">
            <button
              type="button"
              onClick={onAddExpense}
              className="w-full h-11 rounded-xl hero-card text-white text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>Add Entry</span>
            </button>
          </div>
        </nav>
      </div>

      <div className="px-4 py-3.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2.5 shrink-0">
        <PWAInstallButton />
        <div className="px-1 text-xs text-slate-500 dark:text-slate-400">
          {APP_NAME} · v{APP_VERSION}
        </div>
      </div>
    </aside>
  );
}

interface BottomNavBarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onAddExpense: () => void;
}

export function BottomNavBar({
  activeRoute,
  onNavigate,
  onAddExpense,
}: BottomNavBarProps) {
  const isHome = activeRoute === 'home';
  const isTransactions = activeRoute === 'transactions';
  const isStatistics = activeRoute === 'statistics';
  const isAccounts = activeRoute === 'accounts';

  // Grid columns: 0=Home, 1=Statistics, 2=+, 3=History, 4=Accounts
  const activeColIndex = isHome
    ? 0
    : isStatistics
      ? 1
      : isTransactions
        ? 3
        : isAccounts
          ? 4
          : -1;

  const renderTab = (
    route: AppRoute,
    label: string,
    Icon: typeof Home,
    active: boolean,
  ) => (
    <button
      key={route}
      type="button"
      onClick={() => onNavigate(route)}
      className={`group relative flex flex-col items-center justify-center min-h-[50px] gap-0.5 transition-colors active:scale-92 cursor-pointer min-w-0 ${
        active
          ? 'text-teal-700 dark:text-teal-400'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
      }`}
      aria-current={active ? 'page' : undefined}
    >
      <span className="relative flex items-center justify-center w-10 h-8">
        {active && (
          <>
            <span
              key={`${route}-ripple`}
              aria-hidden="true"
              className="absolute inset-0 rounded-full border-2 border-teal-500/50 dark:border-teal-400/50 animate-nav-ripple pointer-events-none"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0.5 rounded-2xl bg-teal-50 dark:bg-teal-500/15 transition-all duration-300"
            />
          </>
        )}
        <Icon
          key={active ? `${route}-flip` : `${route}-idle`}
          className={`relative z-10 w-[20px] h-[20px] shrink-0 transition-transform duration-200 ${
            active ? 'animate-nav-flip-pop' : 'group-active:scale-90'
          }`}
          strokeWidth={active ? 2.4 : 1.9}
        />
      </span>
      <span
        key={active ? `${route}-lbl-on` : `${route}-lbl-off`}
        className={`text-[10px] leading-none tracking-[-0.01em] whitespace-nowrap truncate max-w-full ${
          active ? 'font-semibold animate-nav-label-rise' : 'font-medium'
        }`}
      >
        {label}
      </span>
    </button>
  );

  return (
    <nav
      aria-label="Bottom navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#11151B]/92 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-800/85 pb-safe"
    >
      <div className="relative grid grid-cols-5 items-center h-[68px] max-w-md mx-auto px-1.5">
        {/* Sliding magnetic top indicator */}
        {activeColIndex >= 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1.5 right-1.5 h-[3px] grid grid-cols-5"
          >
            <div
              className="flex justify-center transition-transform duration-350 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(${activeColIndex * 100}%)` }}
            >
              <span className="w-8 h-[3px] rounded-b-full bg-teal-600 dark:bg-teal-400 shadow-[0_2px_8px_var(--logo-shadow)]" />
            </div>
          </div>
        )}

        {renderTab('home', 'Home', Home, isHome)}
        {renderTab('statistics', 'Statistics', BarChart3, isStatistics)}

        <div className="flex items-center justify-center">
          <div className="relative -mt-6 w-[54px] h-[54px]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[19px] border-2 border-teal-500/45 dark:border-teal-400/40 animate-fab-halo-ring"
            />
            <button
              type="button"
              onClick={onAddExpense}
              data-haptic="heavy"
              aria-label="Add expense manually"
              className="group relative z-10 w-full h-full rounded-[19px] fab-button text-white flex items-center justify-center ring-4 ring-[#F4F6F8] dark:ring-[#0B0E12] transition-all duration-200 active:scale-88 cursor-pointer"
            >
              <Plus
                className="w-6 h-6 transition-transform duration-300 group-hover:rotate-90 group-active:rotate-135"
                strokeWidth={2.5}
              />
            </button>
          </div>
        </div>

        {renderTab('transactions', 'History', ReceiptText, isTransactions)}
        {renderTab('accounts', 'Accounts', Wallet, isAccounts)}
      </div>
    </nav>
  );
}
