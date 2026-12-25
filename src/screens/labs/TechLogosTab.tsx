import { DeveloperAvatar } from '../../components/DeveloperAvatar';
import { TechStack3DLogos } from '../../components/TechStack3DLogos';

export function TechLogosTab() {
  return (
    <div className="space-y-5">
      {/* Main Preview Card */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-8 sm:p-10 flex flex-col items-center text-center gap-5">
        <div className="space-y-1">
          <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
            3D Tech Stack Logos Preview
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Preview how the HTML, Python, and Kotlin 3D-style logos look with the developer credit
            card before adding them to the main app.
          </p>
        </div>

        <div className="pt-2">
          <DeveloperAvatar size="xl" />
        </div>

        <p className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          Developed by R Joshi
        </p>

        <div className="pt-2">
          <TechStack3DLogos />
        </div>
      </section>

      {/* Size Comparison */}
      <section className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 space-y-4">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
            Size Comparison
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Hover or tap any logo badge to see the 3D press effect.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/70 dark:border-slate-800 p-5 flex flex-col items-center justify-center gap-4">
            <TechStack3DLogos compact />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Compact · Onboarding / Cards
            </span>
          </div>

          <div className="rounded-2xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200/70 dark:border-slate-800 p-5 flex flex-col items-center justify-center gap-4">
            <TechStack3DLogos />
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Standard · About Screen
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
