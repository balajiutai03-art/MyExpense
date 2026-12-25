import { useEffect, type CSSProperties } from 'react';
import { Trash2 } from 'lucide-react';
import { formatCurrency } from '../lib/format';
import type { CurrencyCode, TransactionType } from '../types/expense';

export interface SuccessCelebration {
  id: number;
  type: TransactionType;
  mode?: 'saved' | 'deleted';
  amount: number;
  title: string;
  subtitle: string;
}

interface PaymentSuccessOverlayProps {
  celebration: SuccessCelebration | null;
  currency: CurrencyCode;
  onDismiss: () => void;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function PaymentSuccessOverlay({
  celebration,
  currency,
  onDismiss,
}: PaymentSuccessOverlayProps) {
  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 1250);
    return () => window.clearTimeout(timer);
  }, [celebration, onDismiss]);

  if (!celebration) return null;

  const isDeleted = celebration.mode === 'deleted';
  const isIncome = celebration.type === 'income';
  const isTransfer = celebration.type === 'transfer';
  const isLending = celebration.type === 'lending';

  const circleBg = isDeleted
    ? 'bg-rose-500'
    : isIncome
      ? 'bg-emerald-500'
      : isTransfer
        ? 'bg-sky-500'
        : isLending
          ? 'bg-amber-500'
          : 'bg-teal-600';
  const circleShadow = isDeleted
    ? 'shadow-[0_14px_34px_-10px_rgba(244,63,94,0.55)]'
    : isIncome
      ? 'shadow-[0_14px_34px_-10px_rgba(16,185,129,0.55)]'
      : isTransfer
        ? 'shadow-[0_14px_34px_-10px_rgba(14,165,233,0.55)]'
        : isLending
          ? 'shadow-[0_14px_34px_-10px_rgba(245,158,11,0.55)]'
          : 'shadow-[0_14px_34px_-10px_rgba(15,118,110,0.55)]';
  const ringBorder = isDeleted
    ? 'border-rose-400'
    : isIncome
      ? 'border-emerald-400'
      : isTransfer
        ? 'border-sky-400'
        : isLending
          ? 'border-amber-400'
          : 'border-teal-400';
  const sparkColor = isDeleted
    ? 'bg-rose-400'
    : isIncome
      ? 'bg-emerald-400'
      : isTransfer
        ? 'bg-sky-400'
        : isLending
          ? 'bg-amber-400'
          : 'bg-teal-400';
  const amountColor = isDeleted
    ? 'text-rose-600 dark:text-rose-400'
    : isIncome
      ? 'text-emerald-600 dark:text-emerald-400'
      : isTransfer
        ? 'text-sky-600 dark:text-sky-400'
        : isLending
          ? 'text-amber-600 dark:text-amber-400'
          : 'text-slate-900 dark:text-white';
  const label = isDeleted
    ? isIncome
      ? 'Income Deleted'
      : isTransfer
        ? 'Transfer Deleted'
        : isLending
          ? 'Lending Entry Deleted'
          : 'Expense Deleted'
    : isIncome
      ? 'Income Added'
      : isTransfer
        ? 'Transfer Completed'
        : isLending
          ? 'Lending Entry Saved'
          : 'Expense Saved';

  const prefix = !isDeleted && isIncome ? '+' : '';

  return (
    <div
      key={celebration.id}
      role="status"
      aria-live="polite"
      onClick={onDismiss}
      className="fixed inset-0 z-[70] flex items-center justify-center p-6 bg-white/94 dark:bg-[#0B0E12]/94 backdrop-blur-md animate-fade-in cursor-pointer"
    >
      <div className="flex flex-col items-center text-center max-w-xs w-full">
        {/* GPay-style animated badge */}
        <div className="relative w-24 h-24 flex items-center justify-center mb-6">
          {/* Radiating halo ring */}
          <span
            aria-hidden="true"
            className={`absolute inset-0 rounded-full border-[3px] ${ringBorder} animate-gpay-ring`}
          />

          {/* 8 minimal radial sparks */}
          {SPARK_ANGLES.map((angle) => (
            <span
              key={angle}
              aria-hidden="true"
              style={{ '--spark-angle': `${angle}deg` } as CSSProperties}
              className={`absolute w-1.5 h-1.5 rounded-full ${sparkColor} animate-gpay-spark`}
            />
          ))}

          {/* Solid status circle */}
          <div
            className={`relative w-20 h-20 rounded-full ${circleBg} text-white flex items-center justify-center ${circleShadow} animate-gpay-circle`}
          >
            {isDeleted ? (
              <Trash2 className="w-9 h-9 animate-digit-pop" strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <svg viewBox="0 0 40 40" className="w-11 h-11" fill="none" aria-hidden="true">
                <path
                  d="M11 21L17.5 27.5L30 13.5"
                  stroke="currentColor"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="animate-gpay-check"
                />
              </svg>
            )}
          </div>
        </div>

        <p
          className={`font-display text-4xl font-bold tracking-tight tabular-nums animate-digit-pop ${amountColor} ${
            isDeleted ? 'line-through decoration-rose-400/70 decoration-[2.5px]' : ''
          }`}
        >
          {prefix}
          {formatCurrency(celebration.amount, currency)}
        </p>

        <p className="font-display text-base font-bold text-slate-900 dark:text-white mt-3 animate-stagger-1">
          {label}
        </p>

        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 truncate max-w-full animate-stagger-2">
          {celebration.title} · {celebration.subtitle}
        </p>
      </div>
    </div>
  );
}
