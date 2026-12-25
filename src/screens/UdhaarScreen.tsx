import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { formatCurrency, getTodayISO } from '../lib/format';
import type {
  Account,
  CurrencyCode,
  UdhaarDirection,
  UdhaarEntry,
} from '../types/expense';

interface UdhaarScreenProps {
  entries: UdhaarEntry[];
  accounts?: Account[];
  mainAccountId?: string;
  currency: CurrencyCode;
  onCreate: (input: {
    person: string;
    phone?: string;
    direction: UdhaarDirection;
    amount: number;
    date: string;
    dueDate?: string;
    note?: string;
    accountId?: string;
  }) => string | null;
  onUpdate: (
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
  ) => string | null;
  onAddPayment: (
    id: string,
    input: { amount: number; date: string; note?: string },
  ) => string | null;
  onDeletePayment: (entryId: string, paymentId: string) => void;
  onDelete: (id: string) => void;
}

type UdhaarFilter = 'all' | 'lent' | 'borrowed' | 'settled';

export function UdhaarScreen({
  entries,
  accounts = [],
  mainAccountId,
  currency,
  onCreate,
  onUpdate,
  onAddPayment,
  onDeletePayment,
  onDelete,
}: UdhaarScreenProps) {
  const [filter, setFilter] = useState<UdhaarFilter>('all');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [person, setPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [direction, setDirection] = useState<UdhaarDirection>('lent');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => getTodayISO());
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(mainAccountId ?? '');
  const [formError, setFormError] = useState('');

  const [partialTargetId, setPartialTargetId] = useState<string | null>(null);
  const [partialAmount, setPartialAmount] = useState('');
  const [partialDate, setPartialDate] = useState(() => getTodayISO());
  const [partialNote, setPartialNote] = useState('');
  const [partialError, setPartialError] = useState('');

  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UdhaarEntry | null>(null);

  const today = getTodayISO();

  const summary = useMemo(() => {
    let toReceive = 0;
    let toPay = 0;
    let activeCount = 0;
    let overdueCount = 0;
    for (const item of entries) {
      const rem = Math.max(0, item.amount - item.paidAmount);
      if (rem > 0) {
        activeCount += 1;
        if (item.dueDate && item.dueDate < today) overdueCount += 1;
        if (item.direction === 'lent') toReceive += rem;
        else toPay += rem;
      }
    }
    return { toReceive, toPay, net: toReceive - toPay, activeCount, overdueCount };
  }, [entries, today]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries
      .filter((item) => {
        const settled = item.paidAmount >= item.amount;
        if (filter === 'settled' && !settled) return false;
        if (filter === 'lent' && (item.direction !== 'lent' || settled)) return false;
        if (filter === 'borrowed' && (item.direction !== 'borrowed' || settled)) return false;
        if (q) {
          const hay = `${item.person} ${item.note ?? ''} ${item.phone ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aSettled = a.paidAmount >= a.amount ? 1 : 0;
        const bSettled = b.paidAmount >= b.amount ? 1 : 0;
        if (aSettled !== bSettled) return aSettled - bSettled;
        return a.date < b.date ? 1 : -1;
      });
  }, [entries, filter, query]);

  const resetForm = () => {
    setEditingId(null);
    setPerson('');
    setPhone('');
    setDirection('lent');
    setAmount('');
    setDate(getTodayISO());
    setDueDate('');
    setNote('');
    setSelectedAccountId(mainAccountId ?? '');
    setFormError('');
  };

  const openCreateForm = () => {
    if (formOpen && !editingId) {
      setFormOpen(false);
      return;
    }
    resetForm();
    setFormOpen(true);
  };

  const openEditForm = (entry: UdhaarEntry) => {
    setEditingId(entry.id);
    setPerson(entry.person);
    setPhone(entry.phone ?? '');
    setDirection(entry.direction);
    setAmount(String(entry.amount));
    setDate(entry.date);
    setDueDate(entry.dueDate ?? '');
    setNote(entry.note ?? '');
    setFormError('');
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!person.trim()) {
      setFormError('Enter person name.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setFormError('Enter a valid amount greater than 0.');
      return;
    }
    const payload = {
      person: person.trim(),
      phone: phone.trim() || undefined,
      direction,
      amount: num,
      date: date || getTodayISO(),
      dueDate: dueDate || undefined,
      note: note.trim() || undefined,
    };
    const err = editingId
      ? onUpdate(editingId, payload)
      : onCreate({
          ...payload,
          accountId: selectedAccountId || undefined,
        });
    if (err) {
      setFormError(err);
      return;
    }
    resetForm();
    setFormOpen(false);
  };

  const handleSubmitPartial = (entry: UdhaarEntry) => {
    const val = Number(partialAmount);
    if (!Number.isFinite(val) || val <= 0) {
      setPartialError('Enter a valid payment amount.');
      return;
    }
    const err = onAddPayment(entry.id, {
      amount: val,
      date: partialDate || getTodayISO(),
      note: partialNote.trim() || undefined,
    });
    if (err) {
      setPartialError(err);
      return;
    }
    setPartialTargetId(null);
    setPartialAmount('');
    setPartialNote('');
    setPartialError('');
  };

  const handleSettle = (entry: UdhaarEntry) => {
    const remaining = Math.max(0, Math.round((entry.amount - entry.paidAmount) * 100) / 100);
    if (remaining <= 0) return;
    onAddPayment(entry.id, {
      amount: remaining,
      date: getTodayISO(),
      note: 'Full settled',
    });
  };

  return (
    <div className="animate-view-enter space-y-5">
      <div className="hidden lg:flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Lending &amp; Borrowing
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Track money lent to or borrowed from friends and family, including partial repayments.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="min-h-[44px] px-4 rounded-xl hero-card text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-transform"
        >
          {formOpen && !editingId ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formOpen && !editingId ? 'Close Form' : 'Add Loan'}</span>
        </button>
      </div>

      {/* Hero summary */}
      <section className="rounded-3xl hero-card text-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-white/75">Net Lending Balance</p>
            <p className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
              {summary.net >= 0 ? '+' : ''}
              {formatCurrency(summary.net, currency)}
            </p>
            <p className="text-xs text-white/80 mt-1">
              {summary.activeCount} active
              {summary.overdueCount > 0 ? ` · ${summary.overdueCount} overdue` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="lg:hidden min-h-[44px] px-4 rounded-xl bg-white/20 hover:bg-white/30 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {formOpen && !editingId ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{formOpen && !editingId ? 'Close' : 'Add Loan'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-2xl bg-white/14 backdrop-blur-xs p-3.5">
            <p className="text-[11px] font-medium text-white/75">To Receive (Lent)</p>
            <p className="mt-1 font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              {formatCurrency(summary.toReceive, currency)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/14 backdrop-blur-xs p-3.5">
            <p className="text-[11px] font-medium text-white/75">To Pay (Borrowed)</p>
            <p className="mt-1 font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              {formatCurrency(summary.toPay, currency)}
            </p>
          </div>
        </div>
      </section>

      {/* Add / Edit form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 sm:p-6 space-y-4 surface-card"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {editingId ? 'Edit Lending Entry' : 'New Lending Entry'}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFormOpen(false);
              }}
              aria-label="Close form"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('lent')}
              className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                direction === 'lent'
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-50 dark:bg-[#1B222D] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              I Lent (To Receive)
            </button>
            <button
              type="button"
              onClick={() => setDirection('borrowed')}
              className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                direction === 'borrowed'
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-300'
                  : 'bg-slate-50 dark:bg-[#1B222D] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              I Borrowed (To Pay)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Person Name
              </span>
              <input
                type="text"
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Amount
              </span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="1500"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Date
              </span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Return Due Date (optional)
              </span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Phone Number (optional)
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Note (optional)
              </span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Trip split, rent help..."
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            {!editingId && accounts.length > 0 && (
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  {direction === 'lent'
                    ? 'Deduct from Account (tagged as Lending, not Expense)'
                    : 'Add to Account (tagged as Lending, not Income)'}
                </span>
                <select
                  value={selectedAccountId}
                  onChange={(e) => setSelectedAccountId(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="">Ledger only (do not change account balance)</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name}
                      {acc.id === mainAccountId ? ' (Main)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {formError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{formError}</p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFormOpen(false);
              }}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800/70 overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'lent', label: 'To Receive' },
              { id: 'borrowed', label: 'To Pay' },
              { id: 'settled', label: 'Settled' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <label className="relative block w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search person or note..."
            className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </label>
      </div>

      {/* Entries list */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden surface-card">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="text-3xl emoji-apple">🤝</div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {entries.length === 0 ? 'No lending entries yet' : 'No matching entries'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
              {entries.length === 0
                ? 'Tap "Add Loan" to record money lent to or borrowed from someone.'
                : 'Try changing the filter or search text.'}
            </p>
          </div>
        ) : (
          filtered.map((entry) => {
            const remaining = Math.max(0, Math.round((entry.amount - entry.paidAmount) * 100) / 100);
            const settled = remaining === 0;
            const overdue = !settled && Boolean(entry.dueDate && entry.dueDate < today);
            const progressPct = Math.min(100, Math.round((entry.paidAmount / entry.amount) * 100));
            const isPartialOpen = partialTargetId === entry.id;
            const isHistoryOpen = expandedHistoryId === entry.id;

            return (
              <div key={entry.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-slate-800 emoji-squircle flex items-center justify-center text-[22px] emoji-apple shrink-0">
                      {entry.direction === 'lent' ? '🤝' : '🙏'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {entry.person}
                        </p>
                        {entry.phone && (
                          <a
                            href={`tel:${entry.phone}`}
                            aria-label={`Call ${entry.person}`}
                            title={entry.phone}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline shrink-0"
                          >
                            <Phone className="w-3 h-3" />
                            <span className="hidden sm:inline tabular-nums">{entry.phone}</span>
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {entry.direction === 'lent' ? 'To receive' : 'To pay'}
                        {' · '}
                        {entry.date}
                        {entry.dueDate && !settled ? ` · Due ${entry.dueDate}` : ''}
                        {overdue ? ' · Overdue' : ''}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <div className="text-left sm:text-right mr-1">
                      <p
                        className={`text-sm sm:text-base font-bold tabular-nums ${
                          settled
                            ? 'text-slate-400 dark:text-slate-500 line-through'
                            : entry.direction === 'lent'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(settled ? entry.amount : remaining, currency)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {settled
                          ? 'Settled'
                          : overdue
                            ? `Overdue · Paid ${formatCurrency(entry.paidAmount, currency)}`
                            : entry.paidAmount > 0
                              ? `Paid ${formatCurrency(entry.paidAmount, currency)} of ${formatCurrency(entry.amount, currency)}`
                              : 'Pending'}
                      </p>
                    </div>
                  </div>
                </div>

                {!settled && entry.paidAmount > 0 && (
                  <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        entry.direction === 'lent' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {!settled && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPartialTargetId(isPartialOpen ? null : entry.id);
                            setPartialAmount('');
                            setPartialDate(getTodayISO());
                            setPartialNote('');
                            setPartialError('');
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                        >
                          Add Payment
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSettle(entry)}
                          className="min-h-[38px] px-3 rounded-xl bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100 dark:hover:bg-teal-500/25 text-xs font-semibold text-teal-800 dark:text-teal-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Mark Settled</span>
                        </button>
                      </>
                    )}

                    {entry.payments.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExpandedHistoryId(isHistoryOpen ? null : entry.id)}
                        className="min-h-[38px] px-2.5 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <span>History ({entry.payments.length})</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isHistoryOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditForm(entry)}
                      aria-label={`Edit ${entry.person}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(entry)}
                      aria-label={`Delete ${entry.person}`}
                      className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isPartialOpen && (
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/80 dark:border-slate-700/80 p-3.5 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <input
                        type="number"
                        min="1"
                        max={remaining}
                        step="any"
                        value={partialAmount}
                        onChange={(e) => setPartialAmount(e.target.value)}
                        placeholder={`Amount (max ${remaining})`}
                        className="h-10 px-3 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <input
                        type="date"
                        value={partialDate}
                        onChange={(e) => setPartialDate(e.target.value)}
                        className="h-10 px-3 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      <input
                        type="text"
                        value={partialNote}
                        onChange={(e) => setPartialNote(e.target.value)}
                        placeholder="Note (UPI, cash...)"
                        className="h-10 px-3 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    {partialError && (
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        {partialError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPartialTargetId(null)}
                        className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSubmitPartial(entry)}
                        className="min-h-[38px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Record Payment
                      </button>
                    </div>
                  </div>
                )}

                {isHistoryOpen && entry.payments.length > 0 && (
                  <div className="rounded-2xl bg-slate-50/80 dark:bg-[#1B222D]/70 border border-slate-200/70 dark:border-slate-800 divide-y divide-slate-200/60 dark:divide-slate-800 overflow-hidden">
                    {entry.payments.map((pay) => (
                      <div
                        key={pay.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                            {formatCurrency(pay.amount, currency)}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {' · '}
                            {pay.date}
                            {pay.note ? ` · ${pay.note}` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeletePayment(entry.id, pay.id)}
                          aria-label="Remove payment"
                          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lending Entry?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.person}" (${formatCurrency(deleteTarget.amount, currency)}) and its payment history?`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (deleteTarget) {
            onDelete(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
