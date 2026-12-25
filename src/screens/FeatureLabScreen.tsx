import { useState } from 'react';
import {
  Cloud,
  Download,
  FlaskConical,
  Layers,
  Receipt,
  Repeat,
  RotateCcw,
  SunMoon,
  Target,
  WalletCards,
} from 'lucide-react';
import type { CurrencyCode, ThemeMode, Transaction } from '../types/expense';
import {
  createInitialDemoState,
  loadDemoLabState,
  saveDemoLabState,
  type FeatureLabState,
  type LabTabId,
} from './labs/demoData';
import { RecurringTab } from './labs/RecurringTab';
import { GoalsTab } from './labs/GoalsTab';
import { ReceiptsTab } from './labs/ReceiptsTab';
import { ExportsTab } from './labs/ExportsTab';
import { SalaryPlannerTab } from './labs/SalaryPlannerTab';
import { ThemeToggleTab } from './labs/ThemeToggleTab';
import { TechLogosTab } from './labs/TechLogosTab';
import { CloudSyncTab } from './labs/CloudSyncTab';

interface FeatureLabScreenProps {
  realTransactions: Transaction[];
  realAccountCount: number;
  currency: CurrencyCode;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onNotify: (msg: string) => void;
}

const LAB_TABS: { id: LabTabId; label: string; emoji: string; icon: typeof Repeat }[] = [
  { id: 'tech_logos', label: '3D Logos', emoji: '🧊', icon: Layers },
  { id: 'theme_toggle', label: 'Theme Switch', emoji: '🌗', icon: SunMoon },
  { id: 'recurring', label: 'Recurring', emoji: '🔁', icon: Repeat },
  { id: 'goals', label: 'Goals', emoji: '🎯', icon: Target },
  { id: 'receipts', label: 'Receipts', emoji: '🧾', icon: Receipt },
  { id: 'exports', label: 'PDF / CSV', emoji: '📊', icon: Download },
  { id: 'salary_planner', label: 'Salary Plan', emoji: '💵', icon: WalletCards },
  { id: 'sync', label: 'Cloud Sync', emoji: '☁️', icon: Cloud },
];

export function FeatureLabScreen({
  realTransactions,
  realAccountCount,
  currency,
  theme,
  onChangeTheme,
  onNotify,
}: FeatureLabScreenProps) {
  const [activeTab, setActiveTab] = useState<LabTabId>('tech_logos');
  const [state, setState] = useState<FeatureLabState>(() => loadDemoLabState());

  const updateState = (updater: (prev: FeatureLabState) => FeatureLabState) => {
    setState((prev) => {
      const next = updater(prev);
      saveDemoLabState(next);
      return next;
    });
  };

  const handleResetDemo = () => {
    const fresh = createInitialDemoState();
    saveDemoLabState(fresh);
    setState(fresh);
    onNotify('Demo sandbox reset to sample data.');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="rounded-3xl hero-card text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-white/18 backdrop-blur-xs flex items-center justify-center shrink-0">
            <FlaskConical className="w-6 h-6 text-white" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
              Feature Lab (Demo Test)
            </h2>
            <p className="text-xs sm:text-sm text-white/85 mt-1 leading-relaxed max-w-xl">
              Try upcoming features safely here first. Everything is saved in a separate demo
              space so your real accounts and transactions stay untouched.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDemo}
          className="min-h-[44px] px-4 rounded-xl bg-white/18 hover:bg-white/28 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Demo</span>
        </button>
      </div>

      <div
        role="tablist"
        aria-label="Feature Lab demos"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
      >
        {LAB_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] px-3.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                active
                  ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-600 shadow-xs'
                  : 'bg-white dark:bg-[#14181F] text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/70'
              }`}
            >
              <span className="emoji-apple text-base leading-none">{tab.emoji}</span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'recurring' && (
        <RecurringTab
          items={state.recurring}
          currency={currency}
          onChange={(recurring) => updateState((prev) => ({ ...prev, recurring }))}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsTab
          items={state.goals}
          currency={currency}
          onChange={(goals) => updateState((prev) => ({ ...prev, goals }))}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'receipts' && (
        <ReceiptsTab
          items={state.receipts}
          currency={currency}
          onChange={(receipts) => updateState((prev) => ({ ...prev, receipts }))}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'exports' && (
        <ExportsTab
          realTransactions={realTransactions}
          currency={currency}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'salary_planner' && (
        <SalaryPlannerTab
          plan={state.salaryPlanner}
          realTransactions={realTransactions}
          currency={currency}
          onChange={(salaryPlanner) => updateState((prev) => ({ ...prev, salaryPlanner }))}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'tech_logos' && <TechLogosTab />}

      {activeTab === 'theme_toggle' && (
        <ThemeToggleTab
          theme={theme}
          onChangeTheme={onChangeTheme}
          onNotify={onNotify}
        />
      )}

      {activeTab === 'sync' && (
        <CloudSyncTab
          sync={state.sync}
          realTxCount={realTransactions.length}
          realAccountCount={realAccountCount}
          onChange={(sync) => updateState((prev) => ({ ...prev, sync }))}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
