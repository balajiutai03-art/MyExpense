import { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { CurrencyCode } from '../../types/expense';
import {
  addDaysISO,
  GOAL_COLORS,
  LAB_EMOJI_CHOICES,
  labId,
  type SavingsGoal,
} from './demoData';

interface GoalsTabProps {
  items: SavingsGoal[];
  currency: CurrencyCode;
  onChange: (next: SavingsGoal[]) => void;
  onNotify: (msg: string) => void;
}

export function GoalsTab({ items, currency, onChange, onNotify }: GoalsTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [targetDate, setTargetDate] = useState(addDaysISO(120));
  const [emoji, setEmoji] = useState('🎯');
  const [color, setColor] = useState(GOAL_COLORS[0].classes);
  const [customDepositMap, setCustomDepositMap] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const totals = useMemo(() => {
    const target = items.reduce((s, g) => s + g.targetAmount, 0);
    const saved = items.reduce((s, g) => s + g.savedAmount, 0);
    const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
    return { target, saved, pct };
  }, [items]);

  const handleAdjust = (id: string, delta: number) => {
    const next = items.map((g) => {
      if (g.id !== id) return g;
      const updated = Math.max(0, Math.min(g.targetAmount, g.savedAmount + delta));
      if (updated === g.targetAmount && g.savedAmount < g.targetAmount) {
        onNotify(`Goal "${g.name}" completed!`);
      } else {
        onNotify(
          delta > 0
            ? `Added ${formatCurrency(delta, currency)} to "${g.name}".`
            : `Updated "${g.name}".`,
        );
      }
      return { ...g, savedAmount: updated };
    });
    onChange(next);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const target = Number(targetAmount);
    const saved = Math.max(0, Number(savedAmount) || 0);
    if (!trimmed) {
      setError('Enter a goal name.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setError('Enter a valid target amount.');
      return;
    }
    const created: SavingsGoal = {
      id: labId('goal'),
      name: trimmed,
      emoji,
      targetAmount: target,
      savedAmount: Math.min(target, saved),
      targetDate: targetDate || addDaysISO(90),
      color,
    };
    onChange([created, ...items]);
    setName('');
    setTargetAmount('');
    setSavedAmount('0');
    setError('');
    setFormOpen(false);
    onNotify(`Created goal "${trimmed}".`);
  };

  const handleDelete = (id: string) => {
    onChange(items.filter((g) => g.id !== id));
    onNotify('Goal deleted.');
  };

  const calcMonthlyNeeded = (goal: SavingsGoal) => {
    const rem = Math.max(0, goal.targetAmount - goal.savedAmount);
    if (rem === 0) return 0;
    const msLeft = new Date(goal.targetDate).getTime() - Date.now();
    const months = Math.max(1, Math.ceil(msLeft / (1000 * 60 * 60 * 24 * 30)));
    return Math.ceil(rem / months);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Saved Across Goals</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(totals.saved, currency)}{' '}
            <span className="text-sm font-medium text-slate-400 dark:text-slate-500">
              of {formatCurrency(totals.target, currency)}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-56">
          <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 dark:bg-teal-400 transition-all duration-300"
              style={{ width: `${totals.pct}%` }}
            />
          </div>
          <span className="text-sm font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
            {totals.pct}%
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Your Savings Goals</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Test quick deposits and track monthly saving pace.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="min-h-[44px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formOpen ? 'Close' : 'New Goal'}</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Goal Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Laptop Upgrade"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Target Amount</span>
              <input
                type="number"
                min="1"
                step="any"
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="50000"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Already Saved</span>
              <input
                type="number"
                min="0"
                step="any"
                value={savedAmount}
                onChange={(e) => setSavedAmount(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Target Date</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Emoji</span>
            <div className="flex flex-wrap gap-2">
              {LAB_EMOJI_CHOICES.slice(6).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEmoji(c)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl emoji-apple emoji-squircle cursor-pointer ${
                    emoji === c
                      ? 'ring-2 ring-teal-600 bg-teal-50 dark:bg-teal-500/20'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Card Accent</span>
            <div className="flex flex-wrap gap-2">
              {GOAL_COLORS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColor(opt.classes)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-semibold text-white bg-gradient-to-r ${opt.classes} cursor-pointer ${
                    color === opt.classes ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-[#14181F]' : 'opacity-80'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Create Goal
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((goal) => {
          const pct = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
          const rem = Math.max(0, goal.targetAmount - goal.savedAmount);
          const monthlyNeeded = calcMonthlyNeeded(goal);
          const depositInput = customDepositMap[goal.id] ?? '';

          return (
            <div
              key={goal.id}
              className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${goal.color} emoji-squircle flex items-center justify-center text-2xl emoji-apple shrink-0 shadow-xs`}
                  >
                    {goal.emoji}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {goal.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Target {goal.targetDate} · {pct}% done
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(goal.id)}
                  aria-label={`Delete ${goal.name}`}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-lg font-bold text-slate-900 dark:text-white">
                    {formatCurrency(goal.savedAmount, currency)}
                  </span>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Goal {formatCurrency(goal.targetAmount, currency)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${goal.color} transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {rem === 0
                    ? 'Goal reached!'
                    : `Left ${formatCurrency(rem, currency)} · Save ~${formatCurrency(monthlyNeeded, currency)}/mo`}
                </p>
              </div>

              {rem > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleAdjust(goal.id, 500)}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums cursor-pointer"
                  >
                    +500
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAdjust(goal.id, 1000)}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums cursor-pointer"
                  >
                    +1,000
                  </button>
                  <div className="flex items-center gap-1.5 flex-1 min-w-[140px]">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={depositInput}
                      onChange={(e) =>
                        setCustomDepositMap((prev) => ({ ...prev, [goal.id]: e.target.value }))
                      }
                      placeholder="Custom"
                      className="w-full h-[38px] px-3 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = Number(depositInput);
                        if (!Number.isFinite(val) || val <= 0) return;
                        handleAdjust(goal.id, val);
                        setCustomDepositMap((prev) => ({ ...prev, [goal.id]: '' }));
                      }}
                      className="min-h-[38px] px-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
