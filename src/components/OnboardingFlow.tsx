import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { APP_NAME } from '../constants/categories';
import { AppLogo } from './AppLogo';
import { DeveloperAvatar } from './DeveloperAvatar';
import {
  AddExpenseIllustration,
  BackupIllustration,
  DashboardSummaryIllustration,
} from './OnboardingIllustrations';
import {
  AIAssistantIllustration,
  CategoryManagementIllustration,
} from './OnboardingIllustrations';

interface OnboardingFlowProps {
  onComplete: () => void;
}

const TOTAL_STEPS = 7;

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    lockedAxis: 'x' | 'y' | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: null,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setStep((s) => (s < TOTAL_STEPS - 1 ? s + 1 : s));
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => (s > 0 ? s - 1 : s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNext = () => {
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete();
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: Date.now(),
      lockedAxis: null,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;

    if (state.lockedAxis === null) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        state.lockedAxis = 'x';
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore capture errors on touch devices
        }
      } else {
        state.lockedAxis = 'y';
        return;
      }
    }

    if (state.lockedAxis === 'x') {
      const atLeftEdge = step === 0 && dx > 0;
      const atRightEdge = step === TOTAL_STEPS - 1 && dx < 0;
      const damped = atLeftEdge || atRightEdge ? dx * 0.28 : dx;
      setDragOffset(damped);
    }
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startX;
    const elapsed = Date.now() - state.startTime;

    if (state.lockedAxis === 'x') {
      const passedThreshold = Math.abs(dx) > 45 || (Math.abs(dx) > 22 && elapsed < 260);
      if (passedThreshold) {
        if (dx < 0 && step < TOTAL_STEPS - 1) {
          setStep((s) => s + 1);
        } else if (dx > 0 && step > 0) {
          setStep((s) => s - 1);
        }
      }
    }

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore release errors
    }

    dragRef.current.active = false;
    dragRef.current.pointerId = null;
    dragRef.current.lockedAxis = null;
    setIsDragging(false);
    setDragOffset(0);
  };

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#F4F6F8] dark:bg-[#0B0E12] text-slate-900 dark:text-slate-100 flex flex-col justify-between px-5 sm:px-8 pt-[max(env(safe-area-inset-top,0px),1rem)] pb-[max(env(safe-area-inset-bottom,0px),1.25rem)] sm:py-8 select-none">
      {/* Top navigation strip */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between h-10 shrink-0">
        {step > 0 ? (
          <button
            type="button"
            onClick={handleBack}
            className="min-w-[44px] min-h-[44px] -ml-2 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-11" />
        )}

        {step < TOTAL_STEPS - 1 ? (
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[40px] px-3 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Skip
          </button>
        ) : (
          <div className="w-11" />
        )}
      </div>

      {/* Swipeable horizontal step carousel */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className="w-full max-w-md mx-auto flex-1 min-h-0 overflow-hidden touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div
          className="flex h-full items-center will-change-transform"
          style={{
            transform: `translate3d(calc(-${step * 100}% + ${dragOffset}px), 0, 0)`,
            transition: isDragging
              ? 'none'
              : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Slide 1: Welcome */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="mb-5 animate-soft-float">
              <AppLogo size="lg" />
            </div>
            <p className="text-sm font-semibold tracking-wide text-teal-700 dark:text-teal-400 mb-2.5">
              {APP_NAME}
            </p>
            <h1 className="font-display text-[28px] sm:text-[34px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance] mb-3">
              Manage Your Money Easily
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xs">
              Track your daily expenses and understand where your money goes.
            </p>
          </div>

          {/* Slide 2: Add Expenses */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="w-full mb-4 sm:mb-6">
              <AddExpenseIllustration />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-2">
              Add Expenses in Seconds
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              Tap the center plus button anytime to record an amount, choose a category, and save your daily spending effortlessly.
            </p>
          </div>

          {/* Slide 3: AI Voice Assistant */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="w-full mb-4 sm:mb-6">
              <AIAssistantIllustration />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-2">
              AI Voice Assistant
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              Speak naturally in English, Hindi, or Hinglish. Pause briefly and the assistant automatically understands and saves your entries!
            </p>
          </div>

          {/* Slide 4: Category Management */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="w-full mb-4 sm:mb-6">
              <CategoryManagementIllustration />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-2">
              Manage Categories
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              Create custom categories, delete unused ones, and customize your icons and colors to fit your exact spending style.
            </p>
          </div>

          {/* Slide 5: Monthly Summary */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="w-full mb-4 sm:mb-6">
              <DashboardSummaryIllustration />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-2">
              Clear Monthly Summary
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              See your total spending for the current month on Home and review your key highlights anytime from the Dashboard.
            </p>
          </div>

          {/* Slide 6: Safe Data & Backups */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-1">
            <div className="w-full mb-4 sm:mb-6">
              <BackupIllustration />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-2">
              Safe Data &amp; Backups
            </h1>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-sm">
              All records stay stored locally on your device. You can manage preferences and export or restore JSON backups from Settings.
            </p>
          </div>

          {/* Slide 7 (Last): Developer Credit */}
          <div className="w-full h-full shrink-0 flex flex-col items-center justify-center text-center px-2">
            <div className="relative flex items-center justify-center mb-5">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-36 h-36 rounded-full blur-2xl opacity-20 dark:opacity-25"
                style={{ background: 'var(--hero-from)' }}
              />
              <div className="relative animate-soft-float">
                <DeveloperAvatar size="xl" />
              </div>
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.1em] text-teal-700 dark:text-teal-400 mb-2">
              App Developer
            </p>
            <h1 className="font-display text-[26px] sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance] mb-1">
              Developed by Raj
            </h1>
            <p className="text-base font-semibold text-slate-700 dark:text-slate-300 mb-3">
              R.A. Joshi
            </p>
            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400 max-w-xs">
              Built {APP_NAME} to make tracking daily expenses, income, budgets, and accounts fast and private on your device.
            </p>
          </div>
        </div>
      </div>

      {/* Footer progress dots + CTA */}
      <div className="w-full max-w-md mx-auto pt-3 space-y-3.5 sm:space-y-4 shrink-0">
        <div className="space-y-2 text-center">
          <div
            className="flex items-center justify-center gap-2"
            role="tablist"
            aria-label="Onboarding progress"
          >
            {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`Go to step ${idx + 1}`}
                aria-selected={step === idx}
                role="tab"
                className={`h-2 rounded-full transition-all duration-200 cursor-pointer ${
                  step === idx
                    ? 'w-7 bg-teal-700 dark:bg-teal-500'
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-600'
                }`}
              />
            ))}
          </div>
          {step === 0 && (
            <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              Swipe left or tap Get Started
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="w-full h-12 sm:h-13 rounded-2xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white font-semibold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
        >
          <span>
            {step === 0
              ? 'Get Started'
              : step === TOTAL_STEPS - 1
                ? 'Start Using App'
                : 'Next'}
          </span>
          {step < TOTAL_STEPS - 1 && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
