import { Sparkles } from 'lucide-react';

interface LaunchAppIconProps {
  className?: string;
}

export function LaunchAppIcon({ className = '' }: LaunchAppIconProps) {
  return (
    <div
      className={`relative flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Dynamic ambient radial halo behind the icon */}
      <div
        className="absolute -inset-6 rounded-full blur-2xl opacity-40 dark:opacity-50 animate-splash-halo pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, var(--logo-from, #14B8A6) 0%, var(--logo-mid, #0F766E) 50%, transparent 75%)',
        }}
      />

      {/* Concentric pulsing acoustic rings */}
      <span className="absolute w-36 h-36 rounded-full border-2 border-teal-500/40 dark:border-teal-400/30 animate-splash-ring-1 pointer-events-none" />
      <span className="absolute w-36 h-36 rounded-full border-2 border-teal-500/25 dark:border-teal-400/20 animate-splash-ring-2 pointer-events-none" />
      <span className="absolute w-36 h-36 rounded-full border-2 border-teal-400/15 dark:border-teal-300/10 animate-splash-ring-3 pointer-events-none" />

      {/* Floating Top Sparkle Accent */}
      <div className="absolute -top-3 -right-3 z-20 w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 text-amber-950 flex items-center justify-center shadow-[0_4px_14px_rgba(245,158,11,0.5)] animate-splash-sparkle">
        <Sparkles className="w-4 h-4 fill-amber-900" />
      </div>

      {/* Floating Golden Coin Badge */}
      <div className="absolute -bottom-2 -left-3 z-20 w-9 h-9 rounded-full bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 border-2 border-amber-200 text-amber-950 flex items-center justify-center font-display font-extrabold text-sm shadow-[0_6px_16px_rgba(217,119,6,0.45)] animate-splash-coin">
        <span className="drop-shadow-xs font-black">₹</span>
      </div>

      {/* Main 3D Squircle App Icon Container */}
      <div className="relative z-10 w-28 h-28 sm:w-32 sm:h-32 rounded-[28px] sm:rounded-[32px] p-[2px] bg-gradient-to-br from-white/40 via-teal-300/30 to-teal-800/40 dark:from-white/20 dark:via-teal-500/20 dark:to-teal-950/60 shadow-[0_20px_45px_-10px_var(--logo-shadow,rgba(15,118,110,0.55)),0_0_0_1px_rgba(255,255,255,0.2)_inset] animate-splash-icon-pop">
        <div className="w-full h-full rounded-[26px] sm:rounded-[30px] overflow-hidden relative bg-gradient-to-br from-[var(--logo-from,#14B8A6)] via-[var(--logo-mid,#0F766E)] to-[var(--logo-to,#0A4B47)]">
          {/* Glass glare overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-white/30 via-white/5 to-transparent pointer-events-none" />

          {/* Diagonal animated shimmer beam */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full animate-splash-shimmer pointer-events-none" />

          {/* Embedded SVG Artwork */}
          <svg
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full block p-2.5 sm:p-3"
          >
            <defs>
              {/* Back card gradient */}
              <linearGradient id="splash-card-back" x1="20" y1="20" x2="72" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#0284C7" />
              </linearGradient>

              {/* Middle card gradient */}
              <linearGradient id="splash-card-mid" x1="24" y1="26" x2="76" y2="46" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#6366F1" />
              </linearGradient>

              {/* Front leather wallet gradient */}
              <linearGradient id="splash-wallet-front" x1="16" y1="36" x2="80" y2="82" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="40%" stopColor="#F0FDFA" />
                <stop offset="100%" stopColor="#CCFBF1" />
              </linearGradient>

              {/* Metallic Rupee Gradient */}
              <linearGradient id="splash-rupee-grad" x1="30" y1="46" x2="56" y2="72" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#0F766E" />
                <stop offset="50%" stopColor="#0D9488" />
                <stop offset="100%" stopColor="#042F2E" />
              </linearGradient>
            </defs>

            {/* Peeking Credit Card 1 (Tilted Blue) */}
            <rect
              x="26"
              y="18"
              width="46"
              height="24"
              rx="6"
              transform="rotate(-9 26 18)"
              fill="url(#splash-card-back)"
              fillOpacity="0.9"
            />
            {/* Gold chip on blue card */}
            <rect
              x="31"
              y="22"
              width="8"
              height="6"
              rx="1.5"
              transform="rotate(-9 31 22)"
              fill="#FDE68A"
              fillOpacity="0.85"
            />

            {/* Peeking Credit Card 2 (Tilted Purple) */}
            <rect
              x="29"
              y="24"
              width="44"
              height="22"
              rx="6"
              transform="rotate(6 29 24)"
              fill="url(#splash-card-mid)"
              fillOpacity="0.85"
            />

            {/* Wallet Main Front Body */}
            <rect
              x="14"
              y="34"
              width="68"
              height="48"
              rx="14"
              fill="url(#splash-wallet-front)"
              filter="drop-shadow(0 6px 12px rgba(15, 23, 42, 0.2))"
            />

            {/* Wallet subtle stitched border */}
            <rect
              x="17"
              y="37"
              width="62"
              height="42"
              rx="11"
              stroke="#0D9488"
              strokeOpacity="0.18"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />

            {/* Front Pocket Curved Arc */}
            <path
              d="M14 48C30 54 66 54 82 48V70C82 76.6274 76.6274 82 70 82H26C19.3726 82 14 76.6274 14 70V48Z"
              fill="#E6FFFA"
              fillOpacity="0.65"
            />

            {/* Prominent Bold Indian Rupee Symbol */}
            <g transform="translate(4, 2)">
              <path
                d="M32 50H48M32 56H48M36 50C41 50 43.5 52.8 43.5 56C43.5 59.5 40.5 62 34 62L44 71"
                stroke="url(#splash-rupee-grad)"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Wallet Clasp / Buckle */}
            <rect
              x="62"
              y="50"
              width="20"
              height="14"
              rx="7"
              fill="#0F766E"
              filter="drop-shadow(0 2px 4px rgba(0,0,0,0.15))"
            />
            {/* Clasp Gold Stud */}
            <circle cx="69" cy="57" r="3.2" fill="#FDE047" />
            <circle cx="69" cy="57" r="1.5" fill="#B45309" />
          </svg>
        </div>
      </div>
    </div>
  );
}
