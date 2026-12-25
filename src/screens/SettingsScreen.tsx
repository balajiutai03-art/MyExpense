import {
  Sun,
  Moon,
  Monitor,
  ChevronRight,
  DatabaseBackup,
  Info,
  Coins,
} from 'lucide-react';
import { APP_VERSION, CURRENCIES } from '../constants/categories';
import type { AppRoute, AppSettings, CurrencyCode, ThemeMode } from '../types/expense';

interface SettingsScreenProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onNavigate: (route: AppRoute) => void;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onNavigate,
}: SettingsScreenProps) {
  return (
    <div className="animate-view-enter space-y-5 max-w-2xl">
      <div className="hidden lg:block mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize your app appearance, currency, and data backups.
        </p>
      </div>

      {/* Appearance */}
      <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-1">
          App Theme
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Choose light, dark, or match your device theme.
        </p>

        <div
          className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-slate-100 dark:bg-[#10141A]"
          role="radiogroup"
          aria-label="App theme"
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = settings.theme === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onUpdateSettings({ theme: option.value })}
                className={`h-11 rounded-xl flex items-center justify-center gap-2 text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-[#1E242E] text-teal-700 dark:text-teal-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Currency */}
      <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Coins className="w-[18px] h-[18px]" />
          </div>
          <div>
            <label
              htmlFor="settings-currency"
              className="block text-sm font-semibold text-slate-900 dark:text-white"
            >
              Currency
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Default is Indian Rupee (₹ INR)
            </p>
          </div>
        </div>

        <select
          id="settings-currency"
          value={settings.currency}
          onChange={(e) => onUpdateSettings({ currency: e.target.value as CurrencyCode })}
          className="w-full h-12 px-4 rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-200 dark:border-slate-800 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-teal-600 dark:focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all cursor-pointer"
        >
          {CURRENCIES.map((curr) => (
            <option key={curr.code} value={curr.code}>
              {curr.label}
            </option>
          ))}
        </select>
      </section>

      {/* Entry Preferences */}
      <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
        <button
          type="button"
          role="switch"
          aria-checked={settings.amountSuggestionsEnabled === true}
          onClick={() =>
            onUpdateSettings({
              amountSuggestionsEnabled: settings.amountSuggestionsEnabled !== true,
            })
          }
          className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
        >
          <div>
            <span className="block text-sm font-semibold text-slate-900 dark:text-white">
              Quick Amount Suggestions
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Show +50, +100, +200, +500, +1000 chips below amount input.
            </span>
          </div>
          <span
            aria-hidden="true"
            className={`relative w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors duration-200 ${
              settings.amountSuggestionsEnabled === true
                ? 'bg-teal-700 dark:bg-teal-500'
                : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                settings.amountSuggestionsEnabled === true ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </span>
        </button>
      </section>

      {/* Navigation rows */}
      <section className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 overflow-hidden shadow-[0_4px_20px_-10px_rgba(15,23,42,0.06)] dark:shadow-none">
        <button
          type="button"
          onClick={() => onNavigate('backup')}
          className="w-full min-h-[68px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              <DatabaseBackup className="w-[19px] h-[19px]" />
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                Backup &amp; Restore
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Export or restore JSON backup files
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[68px] mr-5" />

        <button
          type="button"
          onClick={() => onNavigate('about')}
          className="w-full min-h-[68px] px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
              <Info className="w-[19px] h-[19px]" />
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-slate-900 dark:text-white">
                About App
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Learn more about My Expense
              </div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[68px] mr-5" />

        <div className="min-h-[60px] px-5 py-4 flex items-center justify-between gap-3">
          <span className="text-[15px] font-medium text-slate-700 dark:text-slate-300">
            App Version
          </span>
          <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
            {APP_VERSION}
          </span>
        </div>
      </section>
    </div>
  );
}
