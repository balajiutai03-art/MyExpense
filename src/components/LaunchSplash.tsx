import { useEffect, useState } from 'react';
import { AppLogo } from './AppLogo';
import { playSound } from '../lib/sounds';

interface LaunchSplashProps {
  onFinish: () => void;
}

export function LaunchSplash({ onFinish }: LaunchSplashProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    // Play subtle welcome sound if user enabled sounds
    const soundTimer = window.setTimeout(() => {
      playSound('notification', false);
    }, 150);

    // 1.8s display window for a clean professional launch
    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, 1800);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, 2100);

    return () => {
      window.clearTimeout(soundTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      role="status"
      aria-label="Launching My Expense"
      className={`fixed inset-0 z-[120] bg-white dark:bg-[#0B0E12] flex flex-col items-center justify-center p-6 select-none transition-opacity duration-300 ease-out ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center space-y-4 animate-splash-logo">
        {/* Official App Logo squircle */}
        <div className="shadow-2xl rounded-[26px] transform transition-transform duration-700 hover:scale-105">
          <AppLogo size="lg" />
        </div>

        {/* Clean Professional Brand Typography */}
        <div className="flex items-baseline justify-center gap-2 font-display text-2xl sm:text-3xl font-bold tracking-tight pt-1">
          <span className="text-slate-900 dark:text-white">My</span>
          <span className="text-teal-700 dark:text-teal-400">Expense</span>
        </div>
      </div>
    </div>
  );
}
