import { useMemo, useState } from 'react';
import { Bell, BellOff, Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { CurrencyCode } from '../../types/expense';
import {
  LAB_EMOJI_CHOICES,
  labId,
  todayISO,
  type RecurringBill,
} from './demoData';

interface RecurringTabProps {
  items: RecurringBill[];
  currency: CurrencyCode;
  onChange: (next: RecurringBill[]) => void;
  onNotify: (msg: string) => void;
}

export function RecurringTab({ items, currency, onChange, onNotify }: RecurringTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [emoji, setEmoji] = useState('🏠');
  const [frequency, setFrequency] = useState<RecurringBill['frequency']>('monthly');
  const [dueDay, setDueDay] = useState('5');
  const [categoryLabel, setCategoryLabel] = useState('Bills');
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [error, setError] = useState('');

  const summary = useMemo(() => {
    const monthlyTotal = items.reduce((sum, item) => {
      if (item.frequency === 'weekly') return sum + item.amount * 4;
      if (item.frequency === 'yearly') return sum + item.amount / 12;
      return sum + item.amount;
    }, 0);
    const paidCount = items.filter((i) => i.paidThisCycle).length;
    const unpaidTotal = items
      .filter((i) => !i.paidThisCycle)
      .reduce((s, i) => s + i.amount, 0);
    return { monthlyTotal, paidCount, unpaidTotal };
  }, [items]);

  const handleTogglePaid = (id: string) => {
    const next = items.map((item) => {
      if (item.id !== id) return item;
      const nowPaid = !item.paidThisCycle;
      onNotify(nowPaid ? `Marked "${item.name}" as paid (demo).` : `Reopened "${item.name}".`);
      return {
        ...item,
        paidThisCycle: nowPaid,
        lastPaidDate: nowPaid ? todayISO() : item.lastPaidDate,
      };
    });
    onChange(next);
  };

  const handleToggleReminder = (id: string) => {
    onChange(
      items.map((item) =>
        item.id === id ? { ...item, reminderEnabled: !item.reminderEnabled } : item,
      ),
    );
  };

  const handleDelete = (id: string) => {
    onChange(items.filter((item) => item.id !== id));
    onNotify('Removed recurring bill.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const num = Number(amount);
    const day = Math.max(1, Math.min(frequency === 'weekly' ? 7 : 31, Number(dueDay) || 1));
    if (!trimmed) {
      setError('Enter a bill or EMI name.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    const created: RecurringBill = {
      id: labId('rec'),
      name: trimmed,
      emoji,
      amount: num,
      frequency,
      dueDay: day,
      categoryLabel: categoryLabel.trim() || 'Bills',
      reminderEnabled,
      paidThisCycle: false,
    };
    onChange([created, ...items]);
    setName('');
    setAmount('');
    setError('');
    setFormOpen(false);
    onNotify(`Added "${trimmed}" recurring bill.`);
  };

  const freqLabel = (f: RecurringBill['frequency'], day: number) => {
    if (f === 'weekly') {
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return `Every ${days[(day - 1) % 7]}`;
    }
    if (f === 'yearly') return `Yearly · Day ${day}`;
    return `Monthly · Day ${day}`;
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Monthly Commitment</p>
          <p className="mt-1 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(Math.round(summary.monthlyTotal), currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending This Cycle</p>
          <p className="mt-1 font-display text-2xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatCurrency(summary.unpaidTotal, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Bills Paid</p>
          <p className="mt-1 font-display text-2xl font-bold text-teal-700 dark:text-teal-400 tabular-nums">
            {summary.paidCount} / {items.length}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Bills &amp; EMI Schedule
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mark bills paid or toggle due-date reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="min-h-[44px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-all"
        >
          {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formOpen ? 'Close' : 'Add Bill'}</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Bill / EMI Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Gym Membership"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Amount</span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Repeat</span>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RecurringBill['frequency'])}
                className="w-full h-11 px-3 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="monthly">Monthly</option>
                <option value="weekly">Weekly</option>
                <option value="yearly">Yearly</option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {frequency === 'weekly' ? 'Day (1=Mon .. 7=Sun)' : 'Due Day (1–31)'}
              </span>
              <input
                type="number"
                min="1"
                max={frequency === 'weekly' ? 7 : 31}
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Category</span>
              <input
                type="text"
                value={categoryLabel}
                onChange={(e) => setCategoryLabel(e.target.value)}
                placeholder="Rent, Internet, EMI..."
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Icon</span>
            <div className="flex flex-wrap gap-2">
              {LAB_EMOJI_CHOICES.slice(0, 10).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setEmoji(choice)}
                  className={`w-11 h-11 rounded-xl flex items-center justify-center text-xl emoji-apple emoji-squircle cursor-pointer transition-transform active:scale-95 ${
                    emoji === choice
                      ? 'ring-2 ring-teal-600 bg-teal-50 dark:bg-teal-500/20'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {choice}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={reminderEnabled}
              onChange={(e) => setReminderEnabled(e.target.checked)}
              className="w-4 h-4 rounded accent-teal-600"
            />
            <span>Remind me before due date</span>
          </label>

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
              Save Bill
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No recurring bills added yet. Tap &ldquo;Add Bill&rdquo; to test this feature.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800/90 emoji-squircle flex items-center justify-center text-[22px] emoji-apple shrink-0">
                  {item.emoji}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {item.categoryLabel} · {freqLabel(item.frequency, item.dueDay)}
                    {item.paidThisCycle ? ' · Paid' : ' · Pending'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mr-1">
                  {formatCurrency(item.amount, currency)}
                </span>

                <button
                  type="button"
                  onClick={() => handleTogglePaid(item.id)}
                  className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                    item.paidThisCycle
                      ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      : 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-500/25'
                  }`}
                >
                  {item.paidThisCycle ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Undo</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Mark Paid</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleReminder(item.id)}
                  aria-label={item.reminderEnabled ? 'Mute reminder' : 'Enable reminder'}
                  title={item.reminderEnabled ? 'Reminder on' : 'Reminder off'}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                    item.reminderEnabled
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {item.reminderEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
