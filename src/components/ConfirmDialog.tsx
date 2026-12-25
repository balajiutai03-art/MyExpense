interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <button
        type="button"
        onClick={onCancel}
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in cursor-pointer"
        aria-label="Close dialog"
      />

      <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#14181F] rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up">
        <h2
          id="confirm-dialog-title"
          className="font-display text-lg font-bold text-slate-900 dark:text-white mb-2"
        >
          {title}
        </h2>
        <p
          id="confirm-dialog-desc"
          className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 mb-6"
        >
          {description}
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`h-11 rounded-xl text-white text-sm font-semibold transition-colors cursor-pointer ${
              destructive
                ? 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-500'
                : 'bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
