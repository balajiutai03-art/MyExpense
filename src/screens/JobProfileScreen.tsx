import { Briefcase, Sparkles } from 'lucide-react';

export function JobProfileScreen() {
  return (
    <div className="animate-view-enter min-h-[60vh] flex items-center justify-center px-4 py-10">
      <div className="relative flex flex-col items-center text-center max-w-sm w-full">
        {/* Animated Icon Stage */}
        <div className="relative w-44 h-44 flex items-center justify-center mb-7">
          {/* Soft ambient glow */}
          <div className="absolute inset-6 rounded-full bg-teal-400/20 dark:bg-teal-400/15 blur-2xl animate-aura-breathe pointer-events-none" />

          {/* Expanding pulse rings */}
          <span
            aria-hidden="true"
            className="absolute w-28 h-28 rounded-full border border-teal-500/35 dark:border-teal-400/30 animate-cs-pulse-ring-1 pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute w-28 h-28 rounded-full border border-teal-500/25 dark:border-teal-400/20 animate-cs-pulse-ring-2 pointer-events-none"
          />

          {/* Orbiting dashed ring with satellite dot */}
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-full border border-dashed border-teal-500/30 dark:border-teal-400/25 animate-cs-orbit pointer-events-none"
          >
            <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-teal-500 dark:bg-teal-400 shadow-[0_0_12px_rgba(20,184,166,0.65)] ring-2 ring-white dark:ring-[#14181F]" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-teal-300 dark:bg-teal-500/80" />
          </div>

          {/* Twinkling sparkles */}
          <Sparkles
            aria-hidden="true"
            className="w-5 h-5 text-teal-500 dark:text-teal-300 absolute top-5 right-5 animate-cs-twinkle-1 pointer-events-none"
            strokeWidth={2}
          />
          <Sparkles
            aria-hidden="true"
            className="w-4 h-4 text-teal-400 dark:text-teal-400/90 absolute bottom-7 left-5 animate-cs-twinkle-2 pointer-events-none"
            strokeWidth={2}
          />

          {/* Floating center briefcase card with glossy sheen */}
          <div className="relative animate-cs-float">
            <div className="hero-card relative w-24 h-24 rounded-3xl flex items-center justify-center overflow-hidden ring-1 ring-white/25">
              <Briefcase className="w-11 h-11 text-white relative z-10 drop-shadow-sm" strokeWidth={1.9} />
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-cs-sheen pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Status badge with animated dot */}
        <div className="animate-stagger-1 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-50 dark:bg-teal-500/15 border border-teal-200/70 dark:border-teal-500/25 mb-4">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-600 dark:bg-teal-400" />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-teal-700 dark:text-teal-300">
            Job Profile
          </span>
        </div>

        {/* Shimmering Coming Soon headline */}
        <h2
          className="animate-stagger-2 font-display text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-slate-900 via-teal-600 to-slate-900 dark:from-white dark:via-teal-300 dark:to-white bg-clip-text text-transparent animate-cs-shimmer-text"
        >
          Coming Soon
        </h2>

        <p className="animate-stagger-3 mt-2.5 text-sm sm:text-[15px] text-slate-500 dark:text-slate-400 leading-relaxed">
          This feature is currently in the works.
        </p>

        {/* Minimal animated progress bar */}
        <div className="animate-stagger-3 mt-6 w-48 h-1.5 rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
          <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-teal-400 via-teal-600 to-teal-400 dark:from-teal-500 dark:via-teal-300 dark:to-teal-500 animate-cs-progress" />
        </div>
      </div>
    </div>
  );
}
