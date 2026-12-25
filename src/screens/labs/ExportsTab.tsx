import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { CurrencyCode, Transaction } from '../../types/expense';
import {
  addDaysISO,
  buildSampleTransactionsForExport,
  downloadTransactionsCsv,
  printTransactionsReport,
  todayISO,
} from './demoData';

interface ExportsTabProps {
  realTransactions: Transaction[];
  currency: CurrencyCode;
  onNotify: (msg: string) => void;
}

type RangePreset = 'this_month' | 'last_30' | 'all';
type SourceMode = 'sample' | 'real';

export function ExportsTab({ realTransactions, currency, onNotify }: ExportsTabProps) {
  const [source, setSource] = useState<SourceMode>('sample');
  const [range, setRange] = useState<RangePreset>('this_month');

  const sampleRows = useMemo(() => buildSampleTransactionsForExport(), []);

  const filtered = useMemo(() => {
    const base = source === 'real' ? realTransactions : sampleRows;
    const today = todayISO();
    const monthPrefix = today.slice(0, 7);
    const cutoff30 = addDaysISO(-30);

    return base
      .filter((tx) => {
        if (range === 'this_month') return tx.date.startsWith(monthPrefix);
        if (range === 'last_30') return tx.date >= cutoff30;
        return true;
      })
      .sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [source, range, realTransactions, sampleRows]);

  const totals = useMemo(() => {
    const expense = filtered
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const income = filtered
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    return { expense, income, net: income - expense };
  }, [filtered]);

  const rangeLabel =
    range === 'this_month'
      ? 'This Month'
      : range === 'last_30'
        ? 'Last 30 Days'
        : 'All Time';

  const handleCsv = () => {
    downloadTransactionsCsv(
      filtered,
      `my-expense-${source}-${range}-${todayISO()}.csv`,
      currency,
    );
    onNotify(`Downloaded CSV (${filtered.length} entries).`);
  };

  const handlePdf = () => {
    printTransactionsReport(
      filtered,
      source === 'real' ? 'My Expense Report' : 'My Expense Demo Report',
      rangeLabel,
      (v) => formatCurrency(v, currency),
    );
    onNotify('Opening print preview to save as PDF.');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Data Source
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => setSource('sample')}
                className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  source === 'sample'
                    ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Demo Sample ({sampleRows.length})
              </button>
              <button
                type="button"
                onClick={() => setSource('real')}
                className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  source === 'real'
                    ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Real Data ({realTransactions.length})
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Period
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
              {(
                [
                  { id: 'this_month', label: 'Month' },
                  { id: 'last_30', label: '30 Days' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`flex-1 min-h-[38px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    range === opt.id
                      ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCsv}
            disabled={filtered.length === 0}
            className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-50 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={handlePdf}
            disabled={filtered.length === 0}
            className="min-h-[44px] px-5 rounded-xl bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 text-white dark:text-slate-900 text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Income ({rangeLabel})</p>
          <p className="mt-1 font-display text-xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatCurrency(totals.income, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Expense ({rangeLabel})</p>
          <p className="mt-1 font-display text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
            {formatCurrency(totals.expense, currency)}
          </p>
        </div>
        <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net</p>
          <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(totals.net, currency)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            Report Preview
          </h4>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} rows
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Date</th>
                <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Title</th>
                <th className="px-4 py-2.5 font-semibold whitespace-nowrap">Category</th>
                <th className="px-4 py-2.5 font-semibold text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    No entries found for this filter.
                  </td>
                </tr>
              ) : (
                filtered.slice(0, 12).map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {tx.date}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white">
                      {tx.title}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400 capitalize whitespace-nowrap">
                      {String(tx.category).replace(/_/g, ' ')}
                    </td>
                    <td
                      className={`px-4 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : tx.type === 'expense'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
