import { useMemo, useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { CurrencyCode, Transaction } from '../../types/expense';
import {
  labId,
  todayISO,
  type SalaryBucket,
  type SalaryPlannerState,
  type SalaryPlanItem,
} from './demoData';

interface SalaryPlannerTabProps {
  plan: SalaryPlannerState;
  realTransactions: Transaction[];
  currency: CurrencyCode;
  onChange: (next: SalaryPlannerState) => void;
  onNotify: (msg: string) => void;
}

const PRESETS: { id: string; label: string; desc: string; n: number; w: number; s: number }[] = [
  { id: '50_30_20', label: '50 / 30 / 20', desc: 'Balanced rule', n: 50, w: 30, s: 20 },
  { id: '60_20_20', label: '60 / 20 / 20', desc: 'Family / bills heavy', n: 60, w: 20, s: 20 },
  { id: '40_20_40', label: '40 / 20 / 40', desc: 'Fast saver', n: 40, w: 20, s: 40 },
];

const BUCKET_META: Record<
  SalaryBucket,
  {
    title: string;
    subtitle: string;
    emoji: string;
    barClass: string;
    textClass: string;
    softBg: string;
  }
> = {
  needs: {
    title: 'Needs',
    subtitle: 'Rent, groceries, bills, fuel',
    emoji: '🏠',
    barClass: 'bg-sky-500',
    textClass: 'text-sky-700 dark:text-sky-400',
    softBg: 'bg-sky-50 dark:bg-sky-500/12',
  },
  wants: {
    title: 'Wants',
    subtitle: 'Outing, shopping, movies',
    emoji: '🎉',
    barClass: 'bg-amber-500',
    textClass: 'text-amber-700 dark:text-amber-400',
    softBg: 'bg-amber-50 dark:bg-amber-500/12',
  },
  savings: {
    title: 'Savings',
    subtitle: 'SIP, FD, emergency fund',
    emoji: '💰',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
    softBg: 'bg-emerald-50 dark:bg-emerald-500/12',
  },
};

export function SalaryPlannerTab({
  plan,
  realTransactions,
  currency,
  onChange,
  onNotify,
}: SalaryPlannerTabProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newBucket, setNewBucket] = useState<SalaryBucket>('needs');
  const [error, setError] = useState('');

  const realMonthIncome = useMemo(() => {
    const prefix = todayISO().slice(0, 7);
    return realTransactions
      .filter((tx) => tx.type === 'income' && tx.date.startsWith(prefix))
      .reduce((sum, tx) => sum + tx.amount, 0);
  }, [realTransactions]);

  const targets = useMemo(() => {
    const income = Math.max(0, plan.monthlyIncome);
    return {
      needs: Math.round((income * plan.needsPct) / 100),
      wants: Math.round((income * plan.wantsPct) / 100),
      savings: Math.round((income * plan.savingsPct) / 100),
    };
  }, [plan.monthlyIncome, plan.needsPct, plan.wantsPct, plan.savingsPct]);

  const allocated = useMemo(() => {
    const totals: Record<SalaryBucket, number> = { needs: 0, wants: 0, savings: 0 };
    for (const item of plan.items) {
      totals[item.bucket] += item.amount;
    }
    return totals;
  }, [plan.items]);

  const handleSliderChange = (bucket: 'needs' | 'wants', rawVal: number) => {
    const val = Math.max(0, Math.min(100, Math.round(rawVal / 5) * 5));
    if (bucket === 'needs') {
      const nextNeeds = Math.min(100, val);
      const remaining = 100 - nextNeeds;
      const nextWants = Math.min(plan.wantsPct, remaining);
      const nextSavings = Math.max(0, remaining - nextWants);
      onChange({ ...plan, needsPct: nextNeeds, wantsPct: nextWants, savingsPct: nextSavings });
    } else {
      const maxWants = 100 - plan.needsPct;
      const nextWants = Math.min(maxWants, val);
      const nextSavings = Math.max(0, maxWants - nextWants);
      onChange({ ...plan, wantsPct: nextWants, savingsPct: nextSavings });
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const amount = Number(newAmount);
    if (!label) {
      setError('Enter item name.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    const created: SalaryPlanItem = {
      id: labId('sp'),
      label,
      bucket: newBucket,
      amount: Math.round(amount),
    };
    onChange({ ...plan, items: [...plan.items, created] });
    setNewLabel('');
    setNewAmount('');
    setError('');
    onNotify(`Added "${label}" to ${BUCKET_META[newBucket].title}.`);
  };

  const handleRemoveItem = (id: string) => {
    onChange({ ...plan, items: plan.items.filter((i) => i.id !== id) });
  };

  const totalPlanned = allocated.needs + allocated.wants + allocated.savings;
  const unallocatedIncome = plan.monthlyIncome - totalPlanned;

  return (
    <div className="space-y-5">
      {/* Income & Rule Controls */}
      <section className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <label className="block flex-1 max-w-xs space-y-1.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Monthly Salary / Income
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={plan.monthlyIncome || ''}
              onChange={(e) =>
                onChange({ ...plan, monthlyIncome: Math.max(0, Number(e.target.value) || 0) })
              }
              placeholder="35000"
              className="w-full h-12 px-4 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </label>

          {realMonthIncome > 0 && (
            <button
              type="button"
              onClick={() => {
                onChange({ ...plan, monthlyIncome: Math.round(realMonthIncome) });
                onNotify('Loaded this month real income (read-only).');
              }}
              className="min-h-[44px] px-4 rounded-xl bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100 dark:hover:bg-teal-500/25 text-xs font-semibold text-teal-800 dark:text-teal-300 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Use Real Income ({formatCurrency(realMonthIncome, currency)})</span>
            </button>
          )}
        </div>

        {/* Presets */}
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Choose Split Formula
          </span>
          <div className="grid grid-cols-3 gap-2">
            {PRESETS.map((preset) => {
              const active =
                plan.needsPct === preset.n &&
                plan.wantsPct === preset.w &&
                plan.savingsPct === preset.s;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...plan,
                      needsPct: preset.n,
                      wantsPct: preset.w,
                      savingsPct: preset.s,
                    })
                  }
                  className={`min-h-[54px] px-2.5 py-2 rounded-xl border text-center cursor-pointer transition-colors ${
                    active
                      ? 'bg-teal-700 dark:bg-teal-600 text-white border-teal-700 dark:border-teal-600'
                      : 'bg-slate-50 dark:bg-[#1B222D] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="block text-xs sm:text-sm font-bold tabular-nums">
                    {preset.label}
                  </span>
                  <span
                    className={`block text-[10px] mt-0.5 ${
                      active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {preset.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual Split Bar */}
        <div className="space-y-2.5">
          <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
            <div
              className="bg-sky-500 transition-all duration-300"
              style={{ width: `${plan.needsPct}%` }}
            />
            <div
              className="bg-amber-500 transition-all duration-300"
              style={{ width: `${plan.wantsPct}%` }}
            />
            <div
              className="bg-emerald-500 transition-all duration-300"
              style={{ width: `${plan.savingsPct}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                <span>Needs</span>
                <span>{plan.needsPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={plan.needsPct}
                onChange={(e) => handleSliderChange('needs', Number(e.target.value))}
                className="w-full accent-sky-500 cursor-pointer"
              />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
                <span>Wants (Savings auto: {plan.savingsPct}%)</span>
                <span>{plan.wantsPct}%</span>
              </div>
              <input
                type="range"
                min="0"
                max={Math.max(0, 100 - plan.needsPct)}
                step="5"
                value={plan.wantsPct}
                onChange={(e) => handleSliderChange('wants', Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </label>
          </div>
        </div>
      </section>

      {/* 3 Allocation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {(['needs', 'wants', 'savings'] as SalaryBucket[]).map((bucket) => {
          const meta = BUCKET_META[bucket];
          const target = targets[bucket];
          const used = allocated[bucket];
          const diff = target - used;
          const pctUsed = target > 0 ? Math.min(100, Math.round((used / target) * 100)) : 0;
          const over = used > target;
          const pctShare =
            bucket === 'needs'
              ? plan.needsPct
              : bucket === 'wants'
                ? plan.wantsPct
                : plan.savingsPct;
          const bucketItems = plan.items.filter((i) => i.bucket === bucket);

          return (
            <section
              key={bucket}
              className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4 flex flex-col gap-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl ${meta.softBg} emoji-squircle flex items-center justify-center text-xl emoji-apple shrink-0`}
                  >
                    {meta.emoji}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {meta.title} · {pctShare}%
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <p className={`font-display text-2xl font-bold tabular-nums ${meta.textClass}`}>
                  {formatCurrency(target, currency)}
                </p>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      over ? 'bg-rose-500' : meta.barClass
                    }`}
                    style={{ width: `${pctUsed}%` }}
                  />
                </div>
                <p
                  className={`text-[11px] font-medium tabular-nums ${
                    over ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Planned {formatCurrency(used, currency)} ·{' '}
                  {over
                    ? `Over by ${formatCurrency(Math.abs(diff), currency)}`
                    : `Left ${formatCurrency(diff, currency)}`}
                </p>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-1">
                {bucketItems.length === 0 ? (
                  <p className="py-2.5 text-xs text-slate-400 dark:text-slate-500">
                    No items planned yet.
                  </p>
                ) : (
                  bucketItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="text-slate-700 dark:text-slate-200 truncate">
                        {item.label}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(item.amount, currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          aria-label={`Remove ${item.label}`}
                          className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Add plan item + Unallocated summary */}
      <form
        onSubmit={handleAddItem}
        className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Add Planned Item
          </h4>
          <span
            className={`text-xs font-semibold tabular-nums ${
              unallocatedIncome < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {unallocatedIncome < 0
              ? `Over salary by ${formatCurrency(Math.abs(unallocatedIncome), currency)}`
              : `Unallocated salary: ${formatCurrency(unallocatedIncome, currency)}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_130px_130px_auto] gap-2.5">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="e.g. House Rent, SIP, Gym"
            className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <select
            value={newBucket}
            onChange={(e) => setNewBucket(e.target.value as SalaryBucket)}
            className="h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="needs">Needs</option>
            <option value="wants">Wants</option>
            <option value="savings">Savings</option>
          </select>
          <input
            type="number"
            min="1"
            step="any"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="Amount"
            className="h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </form>
    </div>
  );
}
