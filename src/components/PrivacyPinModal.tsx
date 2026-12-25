import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Delete, LockKeyhole, X } from 'lucide-react';
import { playSound } from '../lib/sounds';

interface PrivacyPinModalProps {
  open: boolean;
  correctPin: string;
  title?: string;
  subtitle?: string;
  onSuccess: () => void;
  onCancel: () => void;
}

export function PrivacyPinModal({
  open,
  correctPin,
  title = 'Enter Privacy PIN',
  subtitle = 'Verify your PIN to view account & cash balances.',
  onSuccess,
  onCancel,
}: PrivacyPinModalProps) {
  const [enteredPin, setEnteredPin] = useState('');
  const [error, setError] = useState(false);
  const [shaking, setShaking] = useState(false);

  const pinLength = Math.max(4, correctPin.length);
  const enteredPinRef = useRef('');
  const timerRef = useRef<number | null>(null);
  const isCheckingRef = useRef(false);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (isCheckingRef.current) return;
      const current = enteredPinRef.current;
      if (current.length >= pinLength) return;

      const next = current + digit;
      enteredPinRef.current = next;
      setEnteredPin(next);
      setError(false);

      if (next.length === pinLength) {
        isCheckingRef.current = true;
        clearPendingTimer();
        if (next === correctPin) {
          playSound('success', true);
          timerRef.current = window.setTimeout(() => {
            isCheckingRef.current = false;
            onSuccess();
          }, 80);
        } else {
          playSound('error', true);
          setError(true);
          setShaking(true);
          timerRef.current = window.setTimeout(() => {
            setShaking(false);
            enteredPinRef.current = '';
            setEnteredPin('');
            isCheckingRef.current = false;
          }, 420);
        }
      } else {
        playSound('notification', true);
      }
    },
    [clearPendingTimer, correctPin, onSuccess, pinLength],
  );

  const handleDelete = useCallback(() => {
    if (isCheckingRef.current || enteredPinRef.current.length === 0) return;
    playSound('delete', true);
    const next = enteredPinRef.current.slice(0, -1);
    enteredPinRef.current = next;
    setEnteredPin(next);
    setError(false);
  }, []);

  useEffect(() => {
    if (!open) {
      clearPendingTimer();
      isCheckingRef.current = false;
      enteredPinRef.current = '';
      setEnteredPin('');
      setError(false);
      setShaking(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      } else if (/^\d$/.test(e.key)) {
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearPendingTimer();
    };
  }, [open, clearPendingTimer, handleDelete, handleDigitPress, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        onClick={onCancel}
        aria-label="Close PIN prompt"
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-fade-in cursor-pointer"
      />

      <div className="relative z-10 w-full sm:max-w-[340px] bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-2xl px-6 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] animate-sheet-up select-none">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl hero-card text-white flex items-center justify-center shrink-0 shadow-xs">
              <LockKeyhole className="w-5 h-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white leading-tight">
                {title}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel"
            className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PIN Dots */}
        <div
          className={`flex flex-col items-center mb-5 ${shaking ? 'animate-pin-shake' : ''}`}
        >
          <div className="flex items-center justify-center gap-3.5 h-6">
            {Array.from({ length: pinLength }).map((_, idx) => {
              const filled = idx < enteredPin.length;
              return (
                <span
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                    error
                      ? 'bg-rose-500 scale-110'
                      : filled
                        ? 'bg-teal-600 dark:bg-teal-400 scale-110'
                        : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              );
            })}
          </div>
          <p className="h-4 mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {error ? 'Incorrect PIN. Try again.' : ''}
          </p>
        </div>

        {/* Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigitPress(digit)}
              className="h-13 rounded-2xl bg-slate-100/90 hover:bg-slate-200/80 dark:bg-[#1C222C] dark:hover:bg-slate-800 text-slate-900 dark:text-white font-display text-xl font-bold active:scale-94 transition-all cursor-pointer flex items-center justify-center"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={onCancel}
            className="h-13 rounded-2xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer flex items-center justify-center"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => handleDigitPress('0')}
            className="h-13 rounded-2xl bg-slate-100/90 hover:bg-slate-200/80 dark:bg-[#1C222C] dark:hover:bg-slate-800 text-slate-900 dark:text-white font-display text-xl font-bold active:scale-94 transition-all cursor-pointer flex items-center justify-center"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleDelete}
            aria-label="Delete digit"
            className="h-13 rounded-2xl bg-slate-50 hover:bg-slate-200/70 dark:bg-[#171C24] dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 active:scale-94 transition-all cursor-pointer flex items-center justify-center"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
