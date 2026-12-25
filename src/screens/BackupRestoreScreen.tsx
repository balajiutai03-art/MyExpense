import { useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Share2,
  Upload,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { getTodayISO, formatTimestamp } from '../lib/format';
import { buildBackupPayload, parseAndValidateBackup } from '../lib/storage';
import type {
  Account,
  AppSettings,
  BackupPayload,
  BudgetConfig,
  CategoryOverride,
  CustomCategory,
  Transaction,
  UdhaarEntry,
} from '../types/expense';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface BackupRestoreScreenProps {
  transactions: Transaction[];
  accounts: Account[];
  activeAccountId: string;
  budget: BudgetConfig;
  customCategories: CustomCategory[];
  categoryOverrides?: CategoryOverride[];
  udhaar?: UdhaarEntry[];
  settings: AppSettings;
  onboardingCompleted: boolean;
  onRestore: (payload: BackupPayload) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function BackupRestoreScreen({
  transactions,
  accounts,
  activeAccountId,
  budget,
  customCategories,
  categoryOverrides,
  udhaar,
  settings,
  onboardingCompleted,
  onRestore,
  onNotify,
}: BackupRestoreScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [pendingFileName, setPendingFileName] = useState<string>('');

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  const createBackupJson = () => {
    const payload = buildBackupPayload(
      transactions,
      settings,
      onboardingCompleted,
      accounts,
      activeAccountId,
      budget,
      customCategories,
      categoryOverrides,
      udhaar,
    );
    const json = JSON.stringify(payload, null, 2);
    const fileName = `my-expense-backup-${getTodayISO()}.json`;
    return { json, fileName };
  };

  const handleExportDownload = () => {
    try {
      const { json, fileName } = createBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      onNotify('Backup exported successfully.');
    } catch {
      onNotify('Could not export backup file.', 'error');
    }
  };

  const handleExportShare = async () => {
    const { json, fileName } = createBackupJson();
    try {
      const file = new File([json], fileName, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My Expense Backup',
          text: 'Backup of My Expense transactions and settings.',
          files: [file],
        });
        onNotify('Backup shared.');
      } else {
        handleExportDownload();
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }
      handleExportDownload();
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setRestoreError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.json') && file.type && file.type !== 'application/json') {
      setRestoreError('Please select a valid .json backup file.');
      return;
    }

    try {
      const text = await file.text();
      const result = parseAndValidateBackup(text);
      if (result.valid === false) {
        setRestoreError(result.error);
        return;
      }
      setPendingFileName(file.name);
      setPendingBackup(result.payload);
    } catch {
      setRestoreError('Unable to read the selected file. Please try again.');
    }
  };

  const confirmRestore = () => {
    if (!pendingBackup) return;
    onRestore(pendingBackup);
    setPendingBackup(null);
    setPendingFileName('');
    setRestoreError(null);
  };

  return (
    <div className="animate-view-enter space-y-5 max-w-2xl">
      <div className="hidden lg:block mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Backup &amp; Restore
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Save a copy of your expenses and settings or restore from a JSON backup file.
        </p>
      </div>

      {/* Export section */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06]">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
              Export Backup
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              Export all accounts, transactions, and app settings into a single JSON backup file.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
              {accounts.length} {accounts.length === 1 ? 'account' : 'accounts'} ·{' '}
              {transactions.length} {transactions.length === 1 ? 'transaction' : 'transactions'} ·{' '}
              {(udhaar?.length ?? 0)} lending · Settings included
            </p>
          </div>
        </div>

        <div className={`grid gap-2.5 pt-1 ${canShareFiles ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            onClick={handleExportDownload}
            className="h-12 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Save Backup File</span>
          </button>

          {canShareFiles && (
            <button
              type="button"
              onClick={handleExportShare}
              className="h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Backup</span>
            </button>
          )}
        </div>
      </section>

      {/* Restore section */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 sm:p-6 surface-card space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-[14px] bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06]">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-[17px] font-bold text-slate-900 dark:text-white">
              Restore Backup
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
              Choose a previously exported My Expense JSON file. It will be validated before replacing your existing data.
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Choose backup JSON file"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Choose Backup File (.json)</span>
        </button>

        {restoreError && (
          <div
            role="alert"
            className="rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 p-3.5 flex items-start gap-2.5 text-sm text-rose-700 dark:text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{restoreError}</span>
          </div>
        )}
      </section>

      {/* Reassurance note */}
      <div className="px-1 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
        <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
        <span>
          Restoring a backup always asks for confirmation first. Invalid files are rejected without modifying your existing expenses.
        </span>
      </div>

      <ConfirmDialog
        open={Boolean(pendingBackup)}
        title="Replace Existing Data?"
        description={
          pendingBackup
            ? `Backup "${pendingFileName}" exported on ${formatTimestamp(pendingBackup.exportedAt)} contains ${pendingBackup.accounts?.length ?? 1} ${(pendingBackup.accounts?.length ?? 1) === 1 ? 'account' : 'accounts'}, ${pendingBackup.transactions.length} ${pendingBackup.transactions.length === 1 ? 'transaction' : 'transactions'}, and your app settings. Restoring will replace your current data.`
            : ''
        }
        confirmLabel="Restore Data"
        cancelLabel="Cancel"
        destructive
        onConfirm={confirmRestore}
        onCancel={() => {
          setPendingBackup(null);
          setPendingFileName('');
        }}
      />
    </div>
  );
}
