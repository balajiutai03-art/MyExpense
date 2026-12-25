/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ACCOUNT_ID,
  generateId,
  loadAccounts,
  loadActiveAccountId,
  loadBudget,
  loadCategoryOverrides,
  loadCustomCategories,
  loadOnboardingCompleted,
  loadSettings,
  loadTransactions,
  loadUdhaar,
  resetAllAppData,
  saveAccounts,
  saveActiveAccountId,
  saveBudget,
  saveCategoryOverrides,
  saveCustomCategories,
  saveOnboardingCompleted,
  saveSettings,
  saveTransactions,
  saveUdhaar,
} from './lib/storage';
import {
  isValidCustomCategoryId,
  registerCategoryConfig,
  SYSTEM_FALLBACK_CATEGORIES,
} from './constants/categories';
import { sortTransactionsLatestFirst } from './lib/format';
import { setGlobalPrivacyState } from './lib/privacy';
import { setHapticsEnabled, triggerHaptic } from './lib/haptics';
import {
  getDeviceNotificationPermission,
  pushDeviceNotification,
  requestDeviceNotificationPermission,
  setDeviceNotificationsEnabled,
  setDeviceNotificationVibration,
  showDeviceNotification,
  type DeviceNotificationPermission,
} from './lib/deviceNotifications';
import {
  playSound,
  primeAudioContext,
  setSoundEffectsEnabled,
  setSoundEffectsMap,
} from './lib/sounds';
import { useTheme } from './hooks/useTheme';
import type {
  Account,
  AccountType,
  AppRoute,
  AppSettings,
  BackupPayload,
  BudgetConfig,
  CategoryOverride,
  CustomCategory,
  Transaction,
  TransactionInput,
  TransactionType,
  UdhaarDirection,
  UdhaarEntry,
} from './types/expense';
import { OnboardingFlow } from './components/OnboardingFlow';
import { LaunchSplash } from './components/LaunchSplash';
import { PinLockScreen } from './components/PinLockScreen';
import { PrivacyPinModal } from './components/PrivacyPinModal';
import { AppLogo } from './components/AppLogo';
import {
  BottomNavBar,
  DesktopSidebar,
  MobileTopBar,
  SidebarDrawer,
} from './components/NavigationChrome';
import { TransactionDetailSheet } from './components/TransactionDetailSheet';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast, type ToastMessage } from './components/Toast';
import {
  PaymentSuccessOverlay,
  type SuccessCelebration,
} from './components/PaymentSuccessOverlay';
import {
  NotificationsSheet,
  type AppNotification,
} from './components/NotificationsSheet';
import { HomeScreen } from './screens/HomeScreen';
import { AddExpenseScreen } from './screens/AddExpenseScreen';
import { TransactionsScreen } from './screens/TransactionsScreen';
import { StatisticsScreen } from './screens/StatisticsScreen';
import { AccountsScreen } from './screens/AccountsScreen';
import { CategoriesScreen } from './screens/CategoriesScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { MoneyCalendarScreen } from './screens/MoneyCalendarScreen';
import { JobProfileScreen } from './screens/JobProfileScreen';
import { WidgetScreen } from './screens/WidgetScreen';
import { ConfigurationScreen } from './screens/ConfigurationScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { BackupRestoreScreen } from './screens/BackupRestoreScreen';
import { UpdatesScreen } from './screens/UpdatesScreen';
import { AboutScreen } from './screens/AboutScreen';
import { AssistantScreen } from './screens/AssistantScreen';
import { FeatureLabScreen } from './screens/FeatureLabScreen';
import { UdhaarScreen } from './screens/UdhaarScreen';

const NOTIFICATIONS_KEY = 'my_expense_notifications_v1';

function loadNotifications(): AppNotification[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AppNotification[]) : [];
  } catch {
    return [];
  }
}

function saveNotifications(list: AppNotification[]): void {
  try {
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: 'Home',
  assistant: 'AI Assistant',
  add: 'Add Entry',
  transactions: 'Transactions',
  statistics: 'Statistics',
  accounts: 'My Accounts',
  categories: 'Categories',
  budget: 'Budget',
  udhaar: 'Lending',
  calendar: 'Money Calendar',
  labs: 'Feature Lab',
  job_profile: 'Job Profile',
  widget: 'Home Widget',
  configuration: 'Configuration',
  dashboard: 'Dashboard',
  settings: 'Settings',
  backup: 'Backup & Restore',
  updates: 'App Updates',
  about: 'About App',
};

export default function App() {
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(() =>
    loadOnboardingCompleted(),
  );
  const [accounts, setAccounts] = useState<Account[]>(() => loadAccounts());
  const [activeAccountId, setActiveAccountId] = useState<string>(() =>
    loadActiveAccountId(loadAccounts()),
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const initialAccounts = loadAccounts();
    return loadTransactions(initialAccounts[0]?.id ?? DEFAULT_ACCOUNT_ID);
  });
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadSettings();
    if (loaded.privacyAutoHideOnOpen) {
      return { ...loaded, privacyModeEnabled: true };
    }
    return loaded;
  });
  const [budget, setBudget] = useState<BudgetConfig>(() => loadBudget());
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(() =>
    loadCustomCategories(),
  );
  const [categoryOverrides, setCategoryOverrides] = useState<CategoryOverride[]>(() =>
    loadCategoryOverrides(),
  );
  const [udhaar, setUdhaar] = useState<UdhaarEntry[]>(() => loadUdhaar());
  registerCategoryConfig(
    customCategories,
    categoryOverrides,
    settings.expenseCategoryOrder,
    settings.incomeCategoryOrder,
  );

  const [route, setRoute] = useState<AppRoute>('home');
  const [returnRoute, setReturnRoute] = useState<AppRoute>('home');
  const [addInitialType, setAddInitialType] = useState<TransactionType>('expense');
  const [addInitialDate, setAddInitialDate] = useState<string | undefined>(undefined);
  const [txAccountFilter, setTxAccountFilter] = useState<string | undefined>(undefined);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [draftTransactionInput, setDraftTransactionInput] = useState<TransactionInput | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadNotifications(),
  );
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const [deviceNotifPermission, setDeviceNotifPermission] =
    useState<DeviceNotificationPermission>(() => getDeviceNotificationPermission());

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [celebration, setCelebration] = useState<SuccessCelebration | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [privacyPinPromptOpen, setPrivacyPinPromptOpen] = useState(false);
  const [hasExited, setHasExited] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [showSplash, setShowSplash] = useState<boolean>(
    () => settings.launchAnimationEnabled !== false,
  );
  const [pinUnlocked, setPinUnlocked] = useState<boolean>(
    () => !settings.pinLockEnabled || !settings.appPin,
  );
  const toastTimerRef = useRef<number | null>(null);
  const allowExitRef = useRef(false);
  const userActivatedGuardRef = useRef(false);
  const exitTimeoutRef = useRef<number | null>(null);
  const routeRef = useRef<AppRoute>(route);
  routeRef.current = route;

  const overlayStateRef = useRef({
    drawerOpen: false,
    notificationsOpen: false,
    hasSelectedTx: false,
    hasDeleteTarget: false,
    resetConfirmOpen: false,
    exitConfirmOpen: false,
  });
  overlayStateRef.current = {
    drawerOpen,
    notificationsOpen,
    hasSelectedTx: Boolean(selectedTransaction),
    hasDeleteTarget: Boolean(deleteTarget),
    resetConfirmOpen,
    exitConfirmOpen,
  };

  useTheme(settings.theme, settings.accentTheme);

  const animationsEnabled = settings.animationsEnabled !== false;
  useEffect(() => {
    document.documentElement.classList.toggle('no-animations', !animationsEnabled);
  }, [animationsEnabled]);

  const privacyHidden = settings.privacyModeEnabled === true;
  const privacyMaskStyle = settings.privacyMaskStyle === 'blur' ? 'blur' : 'dots';
  const hasPrivacyPinLock =
    settings.privacyPinLockEnabled === true &&
    Boolean(settings.privacyPin && /^\d{4,6}$/.test(settings.privacyPin));
  setGlobalPrivacyState(privacyHidden, privacyMaskStyle);

  useEffect(() => {
    document.documentElement.classList.toggle(
      'privacy-blur-active',
      privacyHidden && privacyMaskStyle === 'blur',
    );
  }, [privacyHidden, privacyMaskStyle]);

  const soundEnabled = settings.soundEnabled !== false;
  useEffect(() => {
    setSoundEffectsEnabled(soundEnabled);
  }, [soundEnabled]);

  const vibrationEnabled = settings.vibrationEnabled !== false;
  const deviceNotificationsEnabled = settings.deviceNotificationsEnabled !== false;
  useEffect(() => {
    setHapticsEnabled(vibrationEnabled);
    setDeviceNotificationVibration(vibrationEnabled);
  }, [vibrationEnabled]);

  useEffect(() => {
    setDeviceNotificationsEnabled(deviceNotificationsEnabled);
  }, [deviceNotificationsEnabled]);

  useEffect(() => {
    if (!vibrationEnabled) return;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;

      const interactive = target.closest(
        'button, [role="tab"], [role="switch"], [role="menuitem"], a[href], label.uiverse-theme-toggle',
      );
      if (!interactive) return;

      if (
        (interactive instanceof HTMLButtonElement && interactive.disabled) ||
        interactive.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }

      const explicit = interactive.getAttribute('data-haptic');
      if (explicit === 'none') return;
      if (explicit === 'heavy') {
        triggerHaptic('heavy');
        return;
      }
      if (explicit === 'soft') {
        triggerHaptic('soft');
        return;
      }
      if (
        explicit === 'switch' ||
        interactive.getAttribute('role') === 'tab' ||
        interactive.getAttribute('role') === 'switch' ||
        interactive.classList.contains('uiverse-theme-toggle')
      ) {
        triggerHaptic('switch');
        return;
      }

      triggerHaptic('tap');
    };

    window.addEventListener('click', handleClick, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener('click', handleClick, { capture: true });
    };
  }, [vibrationEnabled]);

  useEffect(() => {
    setSoundEffectsMap(settings.soundMap);
  }, [settings.soundMap]);

  useEffect(() => {
    const unlock = () => primeAudioContext();
    window.addEventListener('pointerdown', unlock, { capture: true, once: true });
    window.addEventListener('keydown', unlock, { capture: true, once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock, { capture: true });
      window.removeEventListener('keydown', unlock, { capture: true });
    };
  }, []);

  useEffect(() => {
    if (!onboardingCompleted) return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (!action) return;
    if (action === 'expense' || action === 'income' || action === 'transfer') {
      setReturnRoute('home');
      setAddInitialType(action);
      setEditingTransaction(null);
      setRoute('add');
    } else if (action === 'accounts') {
      setRoute('accounts');
    }
    window.history.replaceState({ myExpenseGuard: 'root' }, '', window.location.pathname);
  }, [onboardingCompleted]);

  const armExitGuard = useCallback((targetRoute: AppRoute) => {
    if (userActivatedGuardRef.current) return;
    userActivatedGuardRef.current = true;
    const state = window.history.state as { myExpenseGuard?: string } | null;
    if (state?.myExpenseGuard !== 'route') {
      window.history.replaceState({ myExpenseGuard: 'root' }, '');
      window.history.pushState({ myExpenseGuard: 'route', route: 'home' }, '');
      if (targetRoute !== 'home') {
        window.history.pushState({ myExpenseGuard: 'route', route: targetRoute }, '');
      }
    }
  }, []);

  useEffect(() => {
    if (!onboardingCompleted || isResetting || hasExited) return;

    const currentState = window.history.state as { myExpenseGuard?: string } | null;
    if (!currentState?.myExpenseGuard) {
      window.history.replaceState({ myExpenseGuard: 'root' }, '');
    }

    const handleFirstGesture = () => {
      armExitGuard(routeRef.current);
    };

    const handlePopState = (e: PopStateEvent) => {
      if (allowExitRef.current) return;

      const overlays = overlayStateRef.current;
      if (overlays.exitConfirmOpen) {
        setExitConfirmOpen(false);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }
      if (overlays.resetConfirmOpen) {
        setResetConfirmOpen(false);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }
      if (overlays.hasDeleteTarget) {
        setDeleteTarget(null);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }
      if (overlays.notificationsOpen) {
        setNotificationsOpen(false);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }
      if (overlays.hasSelectedTx) {
        setSelectedTransaction(null);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }
      if (overlays.drawerOpen) {
        setDrawerOpen(false);
        window.history.pushState({ myExpenseGuard: 'route', route: routeRef.current }, '');
        return;
      }

      const nextState = e.state as { myExpenseGuard?: string; route?: AppRoute } | null;
      if (nextState?.myExpenseGuard === 'route' && nextState.route) {
        setEditingTransaction(null);
        setRoute(nextState.route);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      if (routeRef.current !== 'home') {
        setEditingTransaction(null);
        setRoute('home');
        window.history.pushState({ myExpenseGuard: 'route', route: 'home' }, '');
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      window.history.pushState({ myExpenseGuard: 'route', route: 'home' }, '');
      setExitConfirmOpen(true);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowExitRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, once: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, once: true });
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      window.removeEventListener('keydown', handleFirstGesture, { capture: true });
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [onboardingCompleted, isResetting, hasExited, armExitGuard]);

  const accountNames = useMemo(
    () => new Map(accounts.map((acc) => [acc.id, acc.name])),
    [accounts],
  );

  const pushNotification = useCallback((message: string) => {
    const entry: AppNotification = {
      id: generateId(),
      message,
      createdAt: new Date().toISOString(),
    };
    setNotifications((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      saveNotifications(next);
      return next;
    });
    setHasUnreadNotifications(true);
    pushDeviceNotification(message);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const duration = 3000;
    if (tone === 'error') {
      playSound('error');
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone, duration });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (exitTimeoutRef.current !== null) {
        window.clearTimeout(exitTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (exitConfirmOpen) {
        setExitConfirmOpen(false);
      } else if (resetConfirmOpen) {
        setResetConfirmOpen(false);
      } else if (deleteTarget) {
        setDeleteTarget(null);
      } else if (notificationsOpen) {
        setNotificationsOpen(false);
      } else if (selectedTransaction) {
        setSelectedTransaction(null);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    exitConfirmOpen,
    resetConfirmOpen,
    deleteTarget,
    notificationsOpen,
    selectedTransaction,
    drawerOpen,
  ]);

  const syncHistoryOnRouteChange = useCallback(
    (prevRoute: AppRoute, nextRoute: AppRoute, forcePush: boolean = false) => {
      if (!userActivatedGuardRef.current) {
        armExitGuard(nextRoute);
        return;
      }
      if (nextRoute === 'home') {
        window.history.replaceState({ myExpenseGuard: 'route', route: 'home' }, '');
      } else if (prevRoute === 'home' || forcePush) {
        window.history.pushState({ myExpenseGuard: 'route', route: nextRoute }, '');
      } else {
        window.history.replaceState({ myExpenseGuard: 'route', route: nextRoute }, '');
      }
    },
    [armExitGuard],
  );

  const navigate = useCallback(
    (nextRoute: AppRoute) => {
      if (nextRoute !== 'add') {
        setEditingTransaction(null);
        setDraftTransactionInput(null);
      }
      if (nextRoute !== routeRef.current) {
        syncHistoryOnRouteChange(routeRef.current, nextRoute);
      }
      setRoute(nextRoute);
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistoryOnRouteChange],
  );

  const openAddEntry = useCallback(
    (initialType: TransactionType = 'expense', initialDate?: string) => {
      const prev = route === 'add' ? 'home' : route;
      setReturnRoute(prev);
      setAddInitialType(initialType);
      setAddInitialDate(initialDate);
      setEditingTransaction(null);
      setDraftTransactionInput(null);
      setSelectedTransaction(null);
      setDrawerOpen(false);
      syncHistoryOnRouteChange(prev, 'add', true);
      setRoute('add');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [route, syncHistoryOnRouteChange],
  );

  const openEditTransaction = useCallback(
    (transaction: Transaction) => {
      const prev = route === 'add' ? 'transactions' : route;
      setReturnRoute(prev);
      setAddInitialType(transaction.type);
      setEditingTransaction(transaction);
      setDraftTransactionInput(null);
      setSelectedTransaction(null);
      syncHistoryOnRouteChange(prev, 'add', true);
      setRoute('add');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [route, syncHistoryOnRouteChange],
  );

  const handleEditAssistantDraft = useCallback(
    (draft: TransactionInput) => {
      setReturnRoute('assistant');
      setAddInitialType(draft.type);
      setAddInitialDate(draft.date);
      setEditingTransaction(null);
      setDraftTransactionInput(draft);
      setSelectedTransaction(null);
      syncHistoryOnRouteChange('assistant', 'add', true);
      setRoute('add');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistoryOnRouteChange],
  );

  const handleViewAccountTransactions = useCallback(
    (accountId: string) => {
      setTxAccountFilter(accountId);
      syncHistoryOnRouteChange(routeRef.current, 'transactions');
      setRoute('transactions');
      setDrawerOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [syncHistoryOnRouteChange],
  );

  const handleConsumeTxAccountFilter = useCallback(() => {
    setTxAccountFilter(undefined);
  }, []);

  const handleQuickCreateAccount = useCallback(
    (input: {
      name: string;
      type: AccountType;
      color?: string;
      emoji?: string;
      openingBalance: number;
      setAsMain?: boolean;
    }): { account?: Account; error?: string } => {
      const name = input.name.trim();
      if (!name) return { error: 'Account name cannot be empty.' };
      if (accounts.some((acc) => acc.name.toLowerCase() === name.toLowerCase())) {
        return { error: 'An account with this name already exists.' };
      }
      const newAccount: Account = {
        id: generateId(),
        name,
        type: input.type,
        color: input.color,
        emoji: input.emoji,
        openingBalance: input.openingBalance,
        createdAt: new Date().toISOString(),
      };
      const nextAccounts = [...accounts, newAccount];
      if (!saveAccounts(nextAccounts)) {
        return { error: 'Could not save the new account on this device.' };
      }
      setAccounts(nextAccounts);
      if (input.setAsMain) {
        saveActiveAccountId(newAccount.id);
        setActiveAccountId(newAccount.id);
      }
      pushNotification(`Added account "${newAccount.name}".`);
      playSound('notification');
      notify(`Added "${newAccount.name}".`);
      return { account: newAccount };
    },
    [accounts, notify, pushNotification],
  );

  const handleCreateAccount = useCallback(
    (input: {
      name: string;
      type: AccountType;
      color?: string;
      emoji?: string;
      openingBalance: number;
      setAsMain?: boolean;
    }): string | null => {
      const result = handleQuickCreateAccount(input);
      return result.error ?? null;
    },
    [handleQuickCreateAccount],
  );

  const handleUpdateAccount = useCallback(
    (
      accountId: string,
      input: {
        name: string;
        type: AccountType;
        color?: string;
        emoji?: string;
        openingBalance: number;
        setAsMain?: boolean;
      },
    ): string | null => {
      const name = input.name.trim();
      if (!name) return 'Account name cannot be empty.';
      if (
        accounts.some(
          (acc) => acc.id !== accountId && acc.name.toLowerCase() === name.toLowerCase(),
        )
      ) {
        return 'An account with this name already exists.';
      }
      const nextAccounts = accounts.map((acc) =>
        acc.id === accountId
          ? {
              ...acc,
              name,
              type: input.type,
              color: input.color,
              emoji: input.emoji,
              openingBalance: input.openingBalance,
            }
          : acc,
      );
      if (!saveAccounts(nextAccounts)) {
        return 'Could not update this account.';
      }
      setAccounts(nextAccounts);
      if (input.setAsMain && accountId !== activeAccountId) {
        saveActiveAccountId(accountId);
        setActiveAccountId(accountId);
      }
      playSound('success');
      notify('Account updated.');
      return null;
    },
    [accounts, activeAccountId, notify],
  );

  const handleDeleteAccount = useCallback(
    (accountId: string) => {
      if (accounts.length <= 1) return;
      const target = accounts.find((acc) => acc.id === accountId);
      const nextAccounts = accounts.filter((acc) => acc.id !== accountId);
      const nextTransactions = transactions.filter(
        (tx) => tx.accountId !== accountId && tx.toAccountId !== accountId,
      );
      if (!saveAccounts(nextAccounts) || !saveTransactions(nextTransactions)) {
        notify('Could not delete account.', 'error');
        return;
      }
      setAccounts(nextAccounts);
      setTransactions(nextTransactions);
      if (activeAccountId === accountId) {
        const nextActiveId = nextAccounts[0].id;
        saveActiveAccountId(nextActiveId);
        setActiveAccountId(nextActiveId);
      }
      setSelectedTransaction(null);
      if (target) {
        pushNotification(`Deleted account "${target.name}".`);
      }
      playSound('delete');
      notify('Account deleted.');
    },
    [accounts, activeAccountId, transactions, notify, pushNotification],
  );

  const handleSetMainAccount = useCallback(
    (accountId: string) => {
      if (accountId === activeAccountId) return;
      const target = accounts.find((acc) => acc.id === accountId);
      if (!target) return;
      saveActiveAccountId(accountId);
      setActiveAccountId(accountId);
      playSound('notification');
      notify(`"${target.name}" set as Main Account.`);
    },
    [accounts, activeAccountId, notify],
  );

  const handleCompleteOnboarding = useCallback(() => {
    saveOnboardingCompleted(true);
    setOnboardingCompleted(true);
    setRoute('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSaveTransaction = useCallback(
    (input: TransactionInput, editingId?: string, trackInLendingLedger?: boolean) => {
      const nowISO = new Date().toISOString();
      let updatedList: Transaction[];

      if (editingId) {
        updatedList = sortTransactionsLatestFirst(
          transactions.map((tx) =>
            tx.id === editingId
              ? {
                  ...tx,
                  ...input,
                  updatedAt: nowISO,
                }
              : tx,
          ),
        );
      } else {
        const newTransaction: Transaction = {
          id: generateId(),
          ...input,
          createdAt: nowISO,
          updatedAt: nowISO,
        };
        updatedList = sortTransactionsLatestFirst([newTransaction, ...transactions]);
      }

      const saved = saveTransactions(updatedList);
      if (!saved) {
        notify('Could not save transaction on this device.', 'error');
        return;
      }

      setTransactions(updatedList);
      setEditingTransaction(null);
      setDraftTransactionInput(null);

      // Sync new lending entry to Lending & Borrowing ledger if requested
      if (!editingId && input.type === 'lending' && trackInLendingLedger) {
        const dir: UdhaarDirection =
          input.lendingDirection === 'borrowed' ? 'borrowed' : 'lent';
        const ledgerEntry: UdhaarEntry = {
          id: generateId(),
          person: input.title,
          direction: dir,
          amount: Math.round(input.amount * 100) / 100,
          paidAmount: 0,
          date: input.date,
          note: input.note,
          payments: [],
          createdAt: nowISO,
          updatedAt: nowISO,
        };
        const nextLedger = [ledgerEntry, ...udhaar];
        if (saveUdhaar(nextLedger)) {
          setUdhaar(nextLedger);
        }
      }

      const typeLabel =
        input.type === 'income'
          ? 'Income'
          : input.type === 'transfer'
            ? 'Transfer'
            : input.type === 'lending'
              ? input.lendingDirection === 'borrowed'
                ? 'Borrowed entry'
                : 'Lent entry'
              : 'Expense';

      if (editingId) {
        const target = returnRoute === 'add' ? 'transactions' : returnRoute;
        syncHistoryOnRouteChange(routeRef.current, target);
        setRoute(target);
        playSound('success');
        notify(`${typeLabel} updated.`);
        pushNotification(`Updated ${typeLabel.toLowerCase()} "${input.title}".`);
      } else {
        syncHistoryOnRouteChange(routeRef.current, 'home');
        setRoute('home');
        const fromLabel = accountNames.get(input.accountId) ?? 'Account';
        const toLabel = input.toAccountId ? accountNames.get(input.toAccountId) ?? 'Account' : '';
        playSound(input.type === 'lending' ? 'notification' : input.type);
        if (animationsEnabled) {
          setCelebration({
            id: Date.now(),
            type: input.type,
            amount: input.amount,
            title: input.title,
            subtitle:
              input.type === 'transfer'
                ? `${fromLabel} → ${toLabel}`
                : input.type === 'lending'
                  ? `Lending · ${input.lendingDirection === 'borrowed' ? 'Borrowed' : 'Lent'} · ${fromLabel}`
                  : fromLabel,
          });
        } else {
          notify(
            input.type === 'transfer'
              ? 'Transfer completed.'
              : `${typeLabel} saved.`,
          );
        }
        pushNotification(
          input.type === 'transfer'
            ? `Transferred to "${toLabel || 'account'}".`
            : input.type === 'lending'
              ? `Recorded lending entry for "${input.title}".`
              : `Added ${typeLabel.toLowerCase()} "${input.title}".`,
        );
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [
      transactions,
      udhaar,
      accountNames,
      returnRoute,
      animationsEnabled,
      notify,
      pushNotification,
      syncHistoryOnRouteChange,
    ],
  );

  const handleSaveAssistantDraft = useCallback(
    (input: TransactionInput): string | null => {
      const nowISO = new Date().toISOString();
      const newTransaction: Transaction = {
        id: generateId(),
        ...input,
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      const updatedList = sortTransactionsLatestFirst([newTransaction, ...transactions]);
      if (!saveTransactions(updatedList)) {
        notify('Could not save transaction on this device.', 'error');
        return null;
      }
      setTransactions(updatedList);
      playSound(input.type === 'lending' ? 'notification' : input.type);
      const typeLabel =
        input.type === 'income'
          ? 'Income'
          : input.type === 'transfer'
            ? 'Transfer'
            : input.type === 'lending'
              ? 'Lending'
              : 'Expense';
      const toLabel = input.toAccountId ? accountNames.get(input.toAccountId) ?? 'Account' : '';
      notify(
        input.type === 'transfer'
          ? `Transfer completed (${input.title}).`
          : `${typeLabel} saved: ${input.title}`,
      );
      pushNotification(
        input.type === 'transfer'
          ? `AI Assistant transferred to "${toLabel || 'account'}".`
          : `AI Assistant saved ${typeLabel.toLowerCase()} "${input.title}".`,
      );
      return newTransaction.id;
    },
    [transactions, accountNames, notify, pushNotification],
  );

  const handleUndoAssistantTransaction = useCallback(
    (transactionId: string): boolean => {
      const target = transactions.find((tx) => tx.id === transactionId);
      if (!target) return false;
      const updatedList = transactions.filter((tx) => tx.id !== transactionId);
      if (!saveTransactions(updatedList)) {
        notify('Could not remove transaction from storage.', 'error');
        return false;
      }
      setTransactions(updatedList);
      playSound('delete');
      notify(`Removed "${target.title}".`);
      pushNotification(`Removed "${target.title}" from AI Assistant.`);
      return true;
    },
    [transactions, notify, pushNotification],
  );

  const handleEditSavedAssistantTransaction = useCallback(
    (transactionId: string) => {
      const target = transactions.find((tx) => tx.id === transactionId);
      if (!target) return;
      setReturnRoute('assistant');
      setAddInitialType(target.type);
      setEditingTransaction(target);
      setDraftTransactionInput(null);
      setSelectedTransaction(null);
      syncHistoryOnRouteChange('assistant', 'add', true);
      setRoute('add');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [transactions, syncHistoryOnRouteChange],
  );

  const handleCancelForm = useCallback(() => {
    const target = returnRoute === 'add' ? 'home' : returnRoute;
    setEditingTransaction(null);
    setDraftTransactionInput(null);
    syncHistoryOnRouteChange(routeRef.current, target);
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [returnRoute, syncHistoryOnRouteChange]);

  const handleRequestDelete = useCallback((transaction: Transaction) => {
    setSelectedTransaction(null);
    setDeleteTarget(transaction);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    const updatedList = transactions.filter((tx) => tx.id !== deleteTarget.id);
    const saved = saveTransactions(updatedList);
    if (!saved) {
      notify('Could not delete transaction from storage.', 'error');
      return;
    }
    const fromLabel = accountNames.get(deleteTarget.accountId) ?? 'Account';
    const toLabel = deleteTarget.toAccountId
      ? accountNames.get(deleteTarget.toAccountId) ?? 'Account'
      : '';
    setTransactions(updatedList);
    pushNotification(`Deleted "${deleteTarget.title}".`);
    playSound('delete');
    if (animationsEnabled) {
      setCelebration({
        id: Date.now(),
        type: deleteTarget.type,
        mode: 'deleted',
        amount: deleteTarget.amount,
        title: deleteTarget.title,
        subtitle: deleteTarget.type === 'transfer' ? `${fromLabel} → ${toLabel}` : fromLabel,
      });
    } else {
      notify('Transaction deleted.');
    }
    setDeleteTarget(null);
  }, [deleteTarget, transactions, accountNames, animationsEnabled, notify, pushNotification]);

  const handleUpdateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      const next: AppSettings = { ...settings, ...partial };
      saveSettings(next);
      setSettings(next);
    },
    [settings],
  );

  const handleTogglePrivacy = useCallback(() => {
    const isCurrentlyHidden = settings.privacyModeEnabled === true;
    if (isCurrentlyHidden) {
      if (hasPrivacyPinLock) {
        setPrivacyPinPromptOpen(true);
        return;
      }
      const next: AppSettings = { ...settings, privacyModeEnabled: false };
      saveSettings(next);
      setSettings(next);
      notify('Account & cash balances visible.');
      return;
    }

    const next: AppSettings = { ...settings, privacyModeEnabled: true };
    saveSettings(next);
    setSettings(next);
    notify(
      hasPrivacyPinLock
        ? 'Balances locked (PIN required to view).'
        : 'Account & cash balances hidden.',
    );
  }, [settings, hasPrivacyPinLock, notify]);

  const handlePrivacyPinSuccess = useCallback(() => {
    setPrivacyPinPromptOpen(false);
    const next: AppSettings = { ...settings, privacyModeEnabled: false };
    saveSettings(next);
    setSettings(next);
    notify('Account & cash balances visible.');
  }, [settings, notify]);

  const handleUpdateBudget = useCallback(
    (next: BudgetConfig) => {
      saveBudget(next);
      setBudget(next);
      playSound('success');
      notify('Budget updated.');
    },
    [notify],
  );

  const handleCreateUdhaar = useCallback(
    (input: {
      person: string;
      phone?: string;
      direction: UdhaarDirection;
      amount: number;
      date: string;
      dueDate?: string;
      note?: string;
      accountId?: string;
    }): string | null => {
      const person = input.person.trim();
      if (!person) return 'Person name cannot be empty.';
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return 'Amount must be greater than zero.';
      }
      const nowISO = new Date().toISOString();
      const roundedAmount = Math.round(input.amount * 100) / 100;
      const entry: UdhaarEntry = {
        id: generateId(),
        person,
        phone: input.phone?.trim() || undefined,
        direction: input.direction,
        amount: roundedAmount,
        paidAmount: 0,
        date: input.date,
        dueDate: input.dueDate || undefined,
        note: input.note?.trim() || undefined,
        payments: [],
        createdAt: nowISO,
        updatedAt: nowISO,
      };
      const next = [entry, ...udhaar];
      if (!saveUdhaar(next)) return 'Could not save lending entry on this device.';
      setUdhaar(next);

      // Optionally log a separate 'lending' transaction (NOT expense/income) to update account balance
      if (input.accountId && accounts.some((acc) => acc.id === input.accountId)) {
        const lendingTx: Transaction = {
          id: generateId(),
          type: 'lending',
          accountId: input.accountId,
          lendingDirection: input.direction,
          amount: roundedAmount,
          title: person,
          category: 'lending',
          date: input.date,
          note: input.note?.trim() || undefined,
          createdAt: nowISO,
          updatedAt: nowISO,
        };
        const updatedTx = sortTransactionsLatestFirst([lendingTx, ...transactions]);
        if (saveTransactions(updatedTx)) {
          setTransactions(updatedTx);
        }
      }

      playSound('notification');
      notify(`Added lending entry for "${entry.person}".`);
      pushNotification(
        entry.direction === 'lent'
          ? `Recorded money lent to "${entry.person}".`
          : `Recorded money borrowed from "${entry.person}".`,
      );
      return null;
    },
    [udhaar, accounts, transactions, notify, pushNotification],
  );

  const handleUpdateUdhaar = useCallback(
    (
      id: string,
      input: {
        person: string;
        phone?: string;
        direction: UdhaarDirection;
        amount: number;
        date: string;
        dueDate?: string;
        note?: string;
      },
    ): string | null => {
      const person = input.person.trim();
      if (!person) return 'Person name cannot be empty.';
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return 'Amount must be greater than zero.';
      }
      const nowISO = new Date().toISOString();
      const roundedAmount = Math.round(input.amount * 100) / 100;
      const next = udhaar.map((item) =>
        item.id === id
          ? {
              ...item,
              person,
              phone: input.phone?.trim() || undefined,
              direction: input.direction,
              amount: roundedAmount,
              paidAmount: Math.min(item.paidAmount, roundedAmount),
              date: input.date,
              dueDate: input.dueDate || undefined,
              note: input.note?.trim() || undefined,
              updatedAt: nowISO,
            }
          : item,
      );
      if (!saveUdhaar(next)) return 'Could not update lending entry.';
      setUdhaar(next);
      playSound('success');
      notify('Lending entry updated.');
      return null;
    },
    [udhaar, notify],
  );

  const handleAddUdhaarPayment = useCallback(
    (id: string, input: { amount: number; date: string; note?: string }): string | null => {
      const target = udhaar.find((item) => item.id === id);
      if (!target) return 'Entry not found.';
      const remaining = Math.max(0, Math.round((target.amount - target.paidAmount) * 100) / 100);
      if (remaining <= 0) return 'This entry is already settled.';
      if (!Number.isFinite(input.amount) || input.amount <= 0) {
        return 'Enter a valid payment amount.';
      }
      const applied = Math.min(remaining, Math.round(input.amount * 100) / 100);
      const nowISO = new Date().toISOString();
      const nextPaid = Math.min(target.amount, Math.round((target.paidAmount + applied) * 100) / 100);
      const payment = {
        id: generateId(),
        amount: applied,
        date: input.date,
        note: input.note?.trim() || (nextPaid >= target.amount ? 'Settled' : 'Partial payment'),
      };
      const next = udhaar.map((item) =>
        item.id === id
          ? {
              ...item,
              paidAmount: nextPaid,
              payments: [payment, ...item.payments],
              updatedAt: nowISO,
            }
          : item,
      );
      if (!saveUdhaar(next)) return 'Could not save payment.';
      setUdhaar(next);
      playSound('success');
      if (nextPaid >= target.amount) {
        notify(`"${target.person}" settled completely.`);
        pushNotification(`Settled balance with "${target.person}".`);
      } else {
        notify('Payment recorded.');
      }
      return null;
    },
    [udhaar, notify, pushNotification],
  );

  const handleDeleteUdhaarPayment = useCallback(
    (entryId: string, paymentId: string) => {
      const nowISO = new Date().toISOString();
      const next = udhaar.map((item) => {
        if (item.id !== entryId) return item;
        const payments = item.payments.filter((p) => p.id !== paymentId);
        const paidAmount = Math.min(
          item.amount,
          Math.round(payments.reduce((sum, p) => sum + p.amount, 0) * 100) / 100,
        );
        return { ...item, payments, paidAmount, updatedAt: nowISO };
      });
      if (!saveUdhaar(next)) {
        notify('Could not remove payment.', 'error');
        return;
      }
      setUdhaar(next);
      playSound('delete');
      notify('Payment removed.');
    },
    [udhaar, notify],
  );

  const handleDeleteUdhaar = useCallback(
    (id: string) => {
      const target = udhaar.find((item) => item.id === id);
      const next = udhaar.filter((item) => item.id !== id);
      if (!saveUdhaar(next)) {
        notify('Could not delete lending entry.', 'error');
        return;
      }
      setUdhaar(next);
      playSound('delete');
      notify(target ? `Deleted "${target.person}".` : 'Lending entry deleted.');
    },
    [udhaar, notify],
  );

  const handleCreateCustomCategory = useCallback(
    (input: {
      kind: 'expense' | 'income';
      label: string;
      icon: string;
      color: string;
    }): { category?: CustomCategory; error?: string } => {
      const label = input.label.trim().slice(0, 24);
      if (!label) {
        return { error: 'Category name cannot be empty.' };
      }
      if (
        customCategories.some(
          (c) => c.kind === input.kind && c.label.toLowerCase() === label.toLowerCase(),
        )
      ) {
        return { error: 'A custom category with this name already exists.' };
      }
      const newCategory: CustomCategory = {
        id: `custom_${generateId()}`,
        kind: input.kind,
        label,
        icon: input.icon,
        color: input.color,
      };
      const next = [...customCategories, newCategory];
      if (!saveCustomCategories(next)) {
        return { error: 'Could not save this category on your device.' };
      }
      registerCategoryConfig(next, categoryOverrides);
      setCustomCategories(next);
      playSound('success');
      notify(`Created "${newCategory.label}" category.`);
      return { category: newCategory };
    },
    [customCategories, categoryOverrides, notify],
  );

  const handleUpdateCategory = useCallback(
    (
      categoryId: string,
      input: {
        label: string;
        icon: string;
        color: string;
      },
    ): string | null => {
      const label = input.label.trim().slice(0, 24);
      if (!label) {
        return 'Category name cannot be empty.';
      }

      if (isValidCustomCategoryId(categoryId)) {
        const target = customCategories.find((c) => c.id === categoryId);
        if (!target) return 'Category not found.';
        if (
          customCategories.some(
            (c) =>
              c.id !== categoryId &&
              c.kind === target.kind &&
              c.label.toLowerCase() === label.toLowerCase(),
          )
        ) {
          return 'Another custom category with this name already exists.';
        }
        const next = customCategories.map((c) =>
          c.id === categoryId
            ? { ...c, label, icon: input.icon, color: input.color }
            : c,
        );
        if (!saveCustomCategories(next)) {
          return 'Could not save changes on your device.';
        }
        registerCategoryConfig(next, categoryOverrides);
        setCustomCategories(next);
        playSound('success');
        notify(`Updated "${label}".`);
        return null;
      }

      const existing = categoryOverrides.find((o) => o.id === categoryId);
      const nextOv: CategoryOverride = {
        ...existing,
        id: categoryId,
        label,
        icon: input.icon,
        color: input.color,
        hidden: false,
      };
      const nextOverrides = existing
        ? categoryOverrides.map((o) => (o.id === categoryId ? nextOv : o))
        : [...categoryOverrides, nextOv];
      if (!saveCategoryOverrides(nextOverrides)) {
        return 'Could not save category changes on your device.';
      }
      registerCategoryConfig(customCategories, nextOverrides);
      setCategoryOverrides(nextOverrides);
      playSound('success');
      notify(`Updated "${label}".`);
      return null;
    },
    [customCategories, categoryOverrides, notify],
  );

  const handleDeleteCategory = useCallback(
    (categoryId: string) => {
      if (SYSTEM_FALLBACK_CATEGORIES.has(categoryId)) return;

      if (isValidCustomCategoryId(categoryId)) {
        const target = customCategories.find((c) => c.id === categoryId);
        if (!target) return;
        const fallbackId = target.kind === 'income' ? 'other_income' : 'other';
        const nextCustom = customCategories.filter((c) => c.id !== categoryId);
        const nextTransactions = transactions.map((tx) =>
          tx.category === categoryId ? { ...tx, category: fallbackId } : tx,
        );

        let nextBudget = budget;
        if (budget.categoryLimits[categoryId] !== undefined) {
          const updatedLimits = { ...budget.categoryLimits };
          delete updatedLimits[categoryId];
          nextBudget = { ...budget, categoryLimits: updatedLimits };
          saveBudget(nextBudget);
          setBudget(nextBudget);
        }

        if (!saveCustomCategories(nextCustom) || !saveTransactions(nextTransactions)) {
          notify('Could not delete category.', 'error');
          return;
        }
        registerCategoryConfig(nextCustom, categoryOverrides);
        setCustomCategories(nextCustom);
        setTransactions(nextTransactions);
        pushNotification(`Deleted category "${target.label}".`);
        playSound('delete');
        notify(`Deleted "${target.label}".`);
        return;
      }

      const existing = categoryOverrides.find((o) => o.id === categoryId);
      const nextOverrides = existing
        ? categoryOverrides.map((o) => (o.id === categoryId ? { ...o, hidden: true } : o))
        : [...categoryOverrides, { id: categoryId, hidden: true }];

      if (!saveCategoryOverrides(nextOverrides)) {
        notify('Could not remove category.', 'error');
        return;
      }

      if (budget.categoryLimits[categoryId] !== undefined) {
        const updatedLimits = { ...budget.categoryLimits };
        delete updatedLimits[categoryId];
        const nextBudget = { ...budget, categoryLimits: updatedLimits };
        saveBudget(nextBudget);
        setBudget(nextBudget);
      }

      registerCategoryConfig(customCategories, nextOverrides);
      setCategoryOverrides(nextOverrides);
      playSound('delete');
      notify('Category removed.');
    },
    [customCategories, categoryOverrides, transactions, budget, notify, pushNotification],
  );

  const handleRestoreCategory = useCallback(
    (categoryId: string) => {
      const nextOverrides = categoryOverrides.filter((o) => o.id !== categoryId);
      if (!saveCategoryOverrides(nextOverrides)) {
        notify('Could not restore category.', 'error');
        return;
      }
      registerCategoryConfig(customCategories, nextOverrides);
      setCategoryOverrides(nextOverrides);
      playSound('success');
      notify('Category restored.');
    },
    [customCategories, categoryOverrides, notify],
  );

  const handleRestoreAllDefaults = useCallback(() => {
    if (!saveCategoryOverrides([])) {
      notify('Could not restore default categories.', 'error');
      return;
    }
    registerCategoryConfig(
      customCategories,
      [],
      settings.expenseCategoryOrder,
      settings.incomeCategoryOrder,
    );
    setCategoryOverrides([]);
    playSound('success');
    notify('Default categories restored.');
  }, [customCategories, settings.expenseCategoryOrder, settings.incomeCategoryOrder, notify]);

  const handleReorderCategories = useCallback(
    (kind: 'expense' | 'income', orderedIds: string[]) => {
      const nextOrder = orderedIds.length > 0 ? orderedIds : undefined;
      const nextSettings: AppSettings =
        kind === 'expense'
          ? { ...settings, expenseCategoryOrder: nextOrder }
          : { ...settings, incomeCategoryOrder: nextOrder };
      saveSettings(nextSettings);
      registerCategoryConfig(
        customCategories,
        categoryOverrides,
        nextSettings.expenseCategoryOrder,
        nextSettings.incomeCategoryOrder,
      );
      setSettings(nextSettings);
      if (orderedIds.length === 0) {
        notify('Category order reset.');
      }
    },
    [settings, customCategories, categoryOverrides, notify],
  );

  const handleRestoreBackup = useCallback(
    (payload: BackupPayload) => {
      const restoredAccounts =
        payload.accounts && payload.accounts.length > 0 ? payload.accounts : accounts;
      const restoredActiveId =
        payload.activeAccountId &&
        restoredAccounts.some((acc) => acc.id === payload.activeAccountId)
          ? payload.activeAccountId
          : restoredAccounts[0].id;

      const txSaved = saveTransactions(payload.transactions);
      const settingsSaved = saveSettings(payload.settings);
      const accSaved = saveAccounts(restoredAccounts);
      saveActiveAccountId(restoredActiveId);
      if (payload.budget) {
        saveBudget(payload.budget);
        setBudget(payload.budget);
      }
      const nextCustomCats = Array.isArray(payload.customCategories)
        ? payload.customCategories
        : customCategories;
      const nextCatOverrides = Array.isArray(payload.categoryOverrides)
        ? payload.categoryOverrides
        : categoryOverrides;
      if (Array.isArray(payload.customCategories)) {
        saveCustomCategories(payload.customCategories);
        setCustomCategories(payload.customCategories);
      }
      if (Array.isArray(payload.categoryOverrides)) {
        saveCategoryOverrides(payload.categoryOverrides);
        setCategoryOverrides(payload.categoryOverrides);
      }
      if (Array.isArray(payload.udhaar)) {
        saveUdhaar(payload.udhaar);
        setUdhaar(payload.udhaar);
      }
      registerCategoryConfig(
        nextCustomCats,
        nextCatOverrides,
        payload.settings.expenseCategoryOrder,
        payload.settings.incomeCategoryOrder,
      );

      if (!txSaved || !settingsSaved || !accSaved) {
        notify('Failed to save restored data on this device.', 'error');
        return;
      }

      saveOnboardingCompleted(true);
      setAccounts(restoredAccounts);
      setActiveAccountId(restoredActiveId);
      setTransactions(payload.transactions);
      setSettings(payload.settings);
      setOnboardingCompleted(true);
      setSelectedTransaction(null);
      setEditingTransaction(null);
      playSound('success');
      notify(`Restored ${payload.transactions.length} transactions.`);
      pushNotification(
        `Restored ${restoredAccounts.length} ${restoredAccounts.length === 1 ? 'account' : 'accounts'} and ${payload.transactions.length} transactions.`,
      );
    },
    [accounts, customCategories, categoryOverrides, notify, pushNotification],
  );

  const handleConfirmResetApp = useCallback(() => {
    allowExitRef.current = true;
    setResetConfirmOpen(false);
    setDrawerOpen(false);
    setIsResetting(true);
    resetAllAppData();
    window.setTimeout(() => {
      window.location.reload();
    }, 900);
  }, []);

  const handleConfirmExit = useCallback(() => {
    allowExitRef.current = true;
    setExitConfirmOpen(false);
    setDrawerOpen(false);
    try {
      window.close();
    } catch {
      // ignore script-close restrictions
    }
    if (window.history.length > 2) {
      window.history.go(-2);
    } else if (window.history.length > 1) {
      window.history.back();
    }
    exitTimeoutRef.current = window.setTimeout(() => {
      setHasExited(true);
    }, 280);
  }, []);

  const handleReopenApp = useCallback(() => {
    allowExitRef.current = false;
    userActivatedGuardRef.current = false;
    setHasExited(false);
    setRoute('home');
    if (settings.launchAnimationEnabled !== false) {
      setShowSplash(true);
    }
  }, [settings.launchAnimationEnabled]);

  const handleFinishSplash = useCallback(() => {
    setShowSplash(false);
  }, []);

  if (isResetting) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] dark:bg-[#0B0E12] flex items-center justify-center p-6 animate-fade-in">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="animate-soft-float">
            <AppLogo size="lg" />
          </div>
          <div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Resetting App...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Clearing all data and restarting My Expense
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (hasExited) {
    return (
      <div className="min-h-screen bg-[#F4F6F8] dark:bg-[#0B0E12] flex items-center justify-center p-6 animate-fade-in">
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-7 text-center shadow-xl">
          <div className="flex justify-center mb-4">
            <AppLogo size="lg" />
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            App Closed
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 mb-6 leading-relaxed">
            My Expense has been closed. You can now close this browser tab or reopen the app.
          </p>
          <button
            type="button"
            onClick={handleReopenApp}
            className="w-full h-11 rounded-xl hero-card text-white text-sm font-semibold active:scale-[0.98] transition-transform cursor-pointer"
          >
            Reopen App
          </button>
        </div>
      </div>
    );
  }

  if ((settings.pinLockEnabled && settings.appPin) || settings.biometricLockEnabled) {
    if (!pinUnlocked) {
      return (
        <PinLockScreen
          correctPin={settings.appPin ?? '1234'}
          biometricEnabled={settings.biometricLockEnabled === true}
          onSuccess={() => setPinUnlocked(true)}
        />
      );
    }
  }

  if (showSplash) {
    return <LaunchSplash onFinish={handleFinishSplash} />;
  }

  if (!onboardingCompleted) {
    return <OnboardingFlow onComplete={handleCompleteOnboarding} />;
  }

  const isAddScreen = route === 'add';
  const showMobileBack = route === 'add';
  const topBarTitle = isAddScreen
    ? editingTransaction
      ? 'Edit Entry'
      : 'Add Entry'
    : ROUTE_TITLES[route];

  const handleMobileBack = () => {
    if (route === 'add') {
      handleCancelForm();
    } else {
      navigate('home');
    }
  };

  const handleOpenNotifications = () => {
    setDeviceNotifPermission(getDeviceNotificationPermission());
    if (hasUnreadNotifications) {
      playSound('notification');
    }
    setNotificationsOpen(true);
    setHasUnreadNotifications(false);
  };

  const handleEnableDeviceNotifications = async () => {
    const permission = await requestDeviceNotificationPermission();
    setDeviceNotifPermission(permission);
    if (permission === 'granted') {
      handleUpdateSettings({ deviceNotificationsEnabled: true });
      const sent = await showDeviceNotification(
        'Phone notifications are now enabled for My Expense!',
        { force: true, tag: 'my-expense-enabled' },
      );
      notify(
        sent
          ? 'Phone notifications enabled! Check your notification bar.'
          : 'Phone notifications enabled.',
      );
    } else if (permission === 'denied') {
      notify('Notifications are blocked in browser settings.', 'error');
    }
  };

  const handleTestDeviceNotification = async () => {
    const sent = await showDeviceNotification(
      'Test alert: notifications are working in your phone bar.',
      { force: true, tag: `my-expense-test-${Date.now()}` },
    );
    notify(
      sent
        ? 'Test notification sent to your phone bar!'
        : 'Could not show notification. Check phone/browser permission.',
      sent ? 'success' : 'error',
    );
  };

  const handleClearNotifications = () => {
    setNotifications([]);
    saveNotifications([]);
    setHasUnreadNotifications(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8] dark:bg-[#0B0E12] text-slate-900 dark:text-slate-100">
      <DesktopSidebar
        activeRoute={route}
        accounts={accounts}
        transactions={transactions}
        settings={settings}
        privacyHidden={privacyHidden}
        privacyMaskStyle={privacyMaskStyle}
        onTogglePrivacy={handleTogglePrivacy}
        onViewAccountTransactions={handleViewAccountTransactions}
        onUpdateSettings={handleUpdateSettings}
        onNavigate={navigate}
        onAddExpense={() => openAddEntry('expense')}
      />

      <SidebarDrawer
        open={drawerOpen}
        activeRoute={route}
        accounts={accounts}
        transactions={transactions}
        settings={settings}
        privacyHidden={privacyHidden}
        privacyMaskStyle={privacyMaskStyle}
        onTogglePrivacy={handleTogglePrivacy}
        onViewAccountTransactions={handleViewAccountTransactions}
        onUpdateSettings={handleUpdateSettings}
        onClose={() => setDrawerOpen(false)}
        onNavigate={navigate}
      />

      <div className="lg:pl-64 min-h-screen flex flex-col">
        <MobileTopBar
          title={topBarTitle}
          showBack={showMobileBack}
          hasUnreadNotifications={hasUnreadNotifications}
          activeRoute={route}
          onBack={handleMobileBack}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenNotifications={handleOpenNotifications}
          onOpenAssistant={() => navigate('assistant')}
        />

        <main
          className={`flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 ${
            route === 'assistant'
              ? 'pt-2.5 lg:pt-4 pb-[92px] lg:pb-5 flex flex-col'
              : `pt-5 lg:pt-8 ${isAddScreen ? 'pb-10' : 'pb-28 lg:pb-12'}`
          }`}
        >
          {route === 'home' && (
            <HomeScreen
              accounts={accounts}
              transactions={transactions}
              currency={settings.currency}
              privacyHidden={privacyHidden}
              privacyMaskStyle={privacyMaskStyle}
              onTogglePrivacy={handleTogglePrivacy}
              onViewAllTransactions={() => navigate('transactions')}
              onOpenAccounts={() => navigate('accounts')}
              onViewAccountTransactions={handleViewAccountTransactions}
              onAddExpense={() => openAddEntry('expense')}
              onSelectTransaction={setSelectedTransaction}
            />
          )}

          {route === 'assistant' && (
            <AssistantScreen
              accounts={accounts}
              mainAccountId={activeAccountId}
              transactions={transactions}
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              currency={settings.currency}
              onSaveDraft={handleSaveAssistantDraft}
              onEditDraft={handleEditAssistantDraft}
              onEditSavedTransaction={handleEditSavedAssistantTransaction}
              onUndoSavedTransaction={handleUndoAssistantTransaction}
            />
          )}

          {route === 'add' && (
            <AddExpenseScreen
              key={`${editingTransaction ? editingTransaction.id : draftTransactionInput ? `draft-${draftTransactionInput.title}-${draftTransactionInput.amount}` : 'new'}-${addInitialType}-${addInitialDate ?? 'today'}`}
              accounts={accounts}
              mainAccountId={activeAccountId}
              transactions={transactions}
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              currency={settings.currency}
              showAmountSuggestions={settings.amountSuggestionsEnabled === true}
              initialType={addInitialType}
              initialDate={addInitialDate}
              editingTransaction={editingTransaction}
              draftInput={draftTransactionInput}
              onSave={handleSaveTransaction}
              onCancel={handleCancelForm}
              onManageAccounts={() => navigate('accounts')}
              onManageCategories={() => navigate('categories')}
              onQuickCreateAccount={handleQuickCreateAccount}
              onCreateCustomCategory={handleCreateCustomCategory}
            />
          )}

          {route === 'transactions' && (
            <TransactionsScreen
              accounts={accounts}
              transactions={transactions}
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              currency={settings.currency}
              initialAccountFilter={txAccountFilter}
              onConsumeInitialAccountFilter={handleConsumeTxAccountFilter}
              onSelectTransaction={setSelectedTransaction}
              onAddExpense={() => openAddEntry('expense')}
            />
          )}

          {route === 'statistics' && (
            <StatisticsScreen
              transactions={transactions}
              currency={settings.currency}
              onSelectTransaction={setSelectedTransaction}
              onAddExpense={() => openAddEntry('expense')}
            />
          )}

          {route === 'accounts' && (
            <AccountsScreen
              accounts={accounts}
              mainAccountId={activeAccountId}
              transactions={transactions}
              currency={settings.currency}
              privacyHidden={privacyHidden}
              privacyMaskStyle={privacyMaskStyle}
              onTogglePrivacy={handleTogglePrivacy}
              onSetMainAccount={handleSetMainAccount}
              onViewAccountTransactions={handleViewAccountTransactions}
              onStartTransfer={() => openAddEntry('transfer')}
              onStartIncome={() => openAddEntry('income')}
              onCreateAccount={handleCreateAccount}
              onUpdateAccount={handleUpdateAccount}
              onDeleteAccount={handleDeleteAccount}
            />
          )}

          {route === 'categories' && (
            <CategoriesScreen
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              expenseCategoryOrder={settings.expenseCategoryOrder}
              incomeCategoryOrder={settings.incomeCategoryOrder}
              transactions={transactions}
              onCreateCategory={handleCreateCustomCategory}
              onUpdateCategory={handleUpdateCategory}
              onReorderCategories={handleReorderCategories}
              onDeleteCategory={handleDeleteCategory}
              onRestoreCategory={handleRestoreCategory}
              onRestoreAllDefaults={handleRestoreAllDefaults}
            />
          )}

          {route === 'budget' && (
            <BudgetScreen
              budget={budget}
              transactions={transactions}
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              currency={settings.currency}
              onUpdateBudget={handleUpdateBudget}
            />
          )}

          {route === 'udhaar' && (
            <UdhaarScreen
              entries={udhaar}
              accounts={accounts}
              mainAccountId={activeAccountId}
              currency={settings.currency}
              onCreate={handleCreateUdhaar}
              onUpdate={handleUpdateUdhaar}
              onAddPayment={handleAddUdhaarPayment}
              onDeletePayment={handleDeleteUdhaarPayment}
              onDelete={handleDeleteUdhaar}
            />
          )}

          {route === 'calendar' && (
            <MoneyCalendarScreen
              accounts={accounts}
              transactions={transactions}
              currency={settings.currency}
              onSelectTransaction={setSelectedTransaction}
              onAddForDate={(dateISO) => openAddEntry('expense', dateISO)}
            />
          )}

          {route === 'labs' && (
            <FeatureLabScreen
              realTransactions={transactions}
              realAccountCount={accounts.length}
              currency={settings.currency}
              theme={settings.theme}
              onChangeTheme={(theme) => handleUpdateSettings({ theme })}
              onNotify={(msg) => notify(msg)}
            />
          )}

          {route === 'job_profile' && <JobProfileScreen />}

          {route === 'widget' && (
            <WidgetScreen
              accounts={accounts}
              transactions={transactions}
              currency={settings.currency}
              onQuickAdd={(type) => openAddEntry(type)}
              onOpenAccounts={() => navigate('accounts')}
              onNotify={(msg) => notify(msg)}
            />
          )}



          {route === 'configuration' && (
            <ConfigurationScreen
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onTogglePrivacy={handleTogglePrivacy}
              onResetApp={() => setResetConfirmOpen(true)}
            />
          )}

          {route === 'dashboard' && (
            <DashboardScreen
              transactions={transactions}
              currency={settings.currency}
              onSelectTransaction={setSelectedTransaction}
            />
          )}

          {route === 'settings' && (
            <SettingsScreen
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onNavigate={navigate}
            />
          )}

          {route === 'backup' && (
            <BackupRestoreScreen
              transactions={transactions}
              accounts={accounts}
              activeAccountId={activeAccountId}
              budget={budget}
              customCategories={customCategories}
              categoryOverrides={categoryOverrides}
              udhaar={udhaar}
              settings={settings}
              onboardingCompleted={onboardingCompleted}
              onRestore={handleRestoreBackup}
              onNotify={notify}
            />
          )}

          {route === 'updates' && (
            <UpdatesScreen
              transactionCount={transactions.length}
              accountCount={accounts.length}
              customCategoryCount={customCategories.length}
              onNotify={notify}
              onBeforeReload={() => {
                allowExitRef.current = true;
              }}
            />
          )}

          {route === 'about' && <AboutScreen />}
        </main>
      </div>

      {!isAddScreen && (
        <BottomNavBar
          activeRoute={route}
          onNavigate={navigate}
          onAddExpense={() => openAddEntry('expense')}
        />
      )}

      <TransactionDetailSheet
        transaction={selectedTransaction}
        currency={settings.currency}
        accountNames={accountNames}
        onClose={() => setSelectedTransaction(null)}
        onEdit={openEditTransaction}
        onRequestDelete={handleRequestDelete}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Transaction?"
        description={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.title}"? Your account balances will update automatically.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <NotificationsSheet
        open={notificationsOpen}
        notifications={notifications}
        devicePermission={deviceNotifPermission}
        deviceNotificationsEnabled={deviceNotificationsEnabled}
        onEnableDeviceNotifications={handleEnableDeviceNotifications}
        onTestDeviceNotification={handleTestDeviceNotification}
        onClose={() => setNotificationsOpen(false)}
        onClearAll={handleClearNotifications}
      />

      <PaymentSuccessOverlay
        celebration={celebration}
        currency={settings.currency}
        onDismiss={() => setCelebration(null)}
      />

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset App?"
        description="This will permanently delete all accounts, transactions, budgets, and settings, then restart the app fresh. Export a backup first if you want to keep your data."
        confirmLabel="Reset & Restart"
        cancelLabel="Cancel"
        destructive
        onConfirm={handleConfirmResetApp}
        onCancel={() => setResetConfirmOpen(false)}
      />

      <ConfirmDialog
        open={exitConfirmOpen}
        title="Exit App?"
        description="Are you sure you want to exit My Expense?"
        confirmLabel="Yes"
        cancelLabel="No"
        onConfirm={handleConfirmExit}
        onCancel={() => setExitConfirmOpen(false)}
      />

      <PrivacyPinModal
        open={privacyPinPromptOpen}
        correctPin={settings.privacyPin ?? ''}
        onSuccess={handlePrivacyPinSuccess}
        onCancel={() => setPrivacyPinPromptOpen(false)}
      />

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
