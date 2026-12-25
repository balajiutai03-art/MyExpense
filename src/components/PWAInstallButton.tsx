import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onInstalled?: () => void;
  onBeforeOpenGuide?: () => void;
}

export function PWAInstallButton({
  onInstalled,
  onBeforeOpenGuide,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideOpen]);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onInstalled?.();
      }
      return;
    }
    onBeforeOpenGuide?.();
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="w-full h-10 px-3.5 rounded-xl bg-teal-50 hover:bg-teal-100/90 dark:bg-teal-500/15 dark:hover:bg-teal-500/22 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-500/25 text-xs font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={2.4} />
        <span>Install App</span>
      </button>

      {guideOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install My Expense app"
          >
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs animate-fade-in cursor-pointer"
              aria-label="Close install guide"
            />
            <div className="relative z-10 w-full sm:max-w-sm max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl px-6 pt-5 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] animate-sheet-up">
              <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-4 sm:hidden" />

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Smartphone className="w-[18px] h-[18px]" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Install My Expense
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <p className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Share className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                    <span>iPhone / iPad (Safari)</span>
                  </p>
                  <p>1. Tap the <strong>Share</strong> button in Safari toolbar.</p>
                  <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                  <p>3. Tap <strong>Add</strong> to install it like an app.</p>
                </div>
              ) : (
                <div className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Android Chrome / Edge
                  </p>
                  <p>1. Open the app link in <strong>Chrome</strong> directly (outside preview).</p>
                  <p>2. Tap the top-right <strong>⋮ Menu</strong> button.</p>
                  <p>3. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    Long-press the installed icon for quick <strong>Expense</strong>, <strong>Income</strong>, <strong>Transfer</strong>, and <strong>Accounts</strong> shortcuts.
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="mt-5 w-full h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
