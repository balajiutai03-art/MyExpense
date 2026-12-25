import { ThemeSkyToggle } from '../../components/ThemeSkyToggle';
import type { ThemeMode } from '../../types/expense';

interface ThemeToggleTabProps {
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  onNotify: (msg: string) => void;
}

export function ThemeToggleTab({
  theme,
  onChangeTheme,
  onNotify,
}: ThemeToggleTabProps) {
  const isSystemDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = theme === 'dark' || (theme === 'system' && isSystemDark);

  const handleToggle = () => {
    const next: ThemeMode = isDark ? 'light' : 'dark';
    onChangeTheme(next);
    onNotify(next === 'dark' ? 'Dark Mode ON.' : 'Light Mode ON.');
  };

  return (
    <div className="space-y-5">
      {/* Main Interactive Showcase */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-8 sm:p-10 flex flex-col items-center text-center gap-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            Animated Day / Night Theme Switch
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Tap the sun / moon switch below to toggle between Light Mode and Dark Mode across the
            whole app.
          </p>
        </div>

        <div className="py-4">
          <ThemeSkyToggle checked={isDark} onToggle={handleToggle} size="lg" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Current Mode: {isDark ? 'Dark Mode' : 'Light Mode'}
          </span>
          {theme === 'system' && <span>· Following System</span>}
        </div>
      </section>

      {/* Size Preview Cards */}
      <section className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Size Preview for Real App Placement
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Compare how the switch looks in Compact (header / sidebar), Medium (settings), and Large.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/70 dark:border-slate-800 p-4 flex flex-col items-center justify-center gap-3">
            <ThemeSkyToggle checked={isDark} onToggle={handleToggle} size="sm" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Small · Top Bar / Menu
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/70 dark:border-slate-800 p-4 flex flex-col items-center justify-center gap-3">
            <ThemeSkyToggle checked={isDark} onToggle={handleToggle} size="md" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Medium · Configuration
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/70 dark:border-slate-800 p-4 flex flex-col items-center justify-center gap-3">
            <ThemeSkyToggle checked={isDark} onToggle={handleToggle} size="lg" />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Large · Hero / Showcase
            </span>
          </div>
        </div>
      </section>

      {/* Mode Selector */}
      <section className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Theme Mode</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose Light, Dark, or follow your phone&apos;s system setting.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
          {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChangeTheme(mode)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                theme === mode
                  ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
