import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'error';
  duration?: number;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss?: () => void;
}

const DEFAULT_DURATION_MS = 3000;

export function Toast({ toast, onDismiss }: ToastProps) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(3);

  useEffect(() => {
    if (!toast) return;
    const duration = toast.duration ?? DEFAULT_DURATION_MS;
    const start = performance.now();
    setSecondsLeft(Math.max(1, Math.ceil(duration / 1000)));

    if (barRef.current) {
      barRef.current.style.transform = 'scaleX(1)';
    }

    let rafId = 0;
    const tick = (now: number) => {
      const elapsed = now - start;
      const remainingMs = Math.max(0, duration - elapsed);
      const ratio = duration > 0 ? remainingMs / duration : 0;

      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${ratio})`;
      }

      const nextSeconds = remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
      setSecondsLeft((prev) => (prev === nextSeconds ? prev : nextSeconds));

      if (remainingMs > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [toast]);

  if (!toast) return null;

  const isError = toast.tone === 'error';

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-[70] w-[calc(100vw-1.5rem)] max-w-[460px] animate-sheet-up pointer-events-none"
    >
      <div
        className={`relative overflow-hidden w-full px-5 pt-3.5 pb-4 rounded-2xl shadow-lg flex items-center gap-3 text-sm font-medium border pointer-events-auto ${
          isError
            ? 'bg-rose-950 text-rose-50 border-rose-800 dark:bg-rose-900 dark:border-rose-700'
            : 'bg-slate-900 text-white border-slate-800 dark:bg-white dark:text-slate-900 dark:border-slate-200'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4.5 h-4.5 text-rose-300 shrink-0" />
        ) : (
          <CheckCircle2 className="w-4.5 h-4.5 text-teal-400 dark:text-teal-600 shrink-0" />
        )}

        <span className="flex-1 min-w-0 leading-snug">{toast.message}</span>

        <span
          aria-hidden="true"
          className={`text-[11px] font-semibold tabular-nums shrink-0 ${
            isError
              ? 'text-rose-200/80'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {secondsLeft}s
        </span>

        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className={`-mr-1.5 p-1 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isError
                ? 'text-rose-200/80 hover:text-white hover:bg-rose-900/70'
                : 'text-slate-400 hover:text-white hover:bg-white/10 dark:text-slate-500 dark:hover:text-slate-900 dark:hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {/* Countdown timer bar */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 bottom-0 h-1 ${
            isError
              ? 'bg-rose-200/20'
              : 'bg-white/15 dark:bg-slate-900/10'
          }`}
        >
          <div
            ref={barRef}
            className={`h-full w-full origin-left ${
              isError
                ? 'bg-rose-400'
                : 'bg-teal-400 dark:bg-teal-600'
            }`}
            style={{ transform: 'scaleX(1)' }}
          />
        </div>
      </div>
    </div>
  );
}
