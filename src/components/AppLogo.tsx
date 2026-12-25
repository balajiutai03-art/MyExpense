interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
}

export function AppLogo({ size = 'md' }: AppLogoProps) {
  const dimension =
    size === 'lg'
      ? 'w-20 h-20 rounded-[22px] shadow-[0_14px_30px_-8px_var(--logo-shadow)]'
      : size === 'sm'
        ? 'w-8 h-8 rounded-[10px] shadow-[0_3px_10px_-3px_var(--logo-shadow)]'
        : 'w-11 h-11 rounded-[14px] shadow-[0_6px_16px_-5px_var(--logo-shadow)]';

  const idSuffix = size;

  return (
    <div
      className={`${dimension} shrink-0 overflow-hidden select-none`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient
            id={`me-bg-${idSuffix}`}
            x1="8"
            y1="4"
            x2="56"
            y2="62"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" style={{ stopColor: 'var(--logo-from)' }} />
            <stop offset="48%" style={{ stopColor: 'var(--logo-mid)' }} />
            <stop offset="100%" style={{ stopColor: 'var(--logo-to)' }} />
          </linearGradient>
          <linearGradient
            id={`me-sheen-${idSuffix}`}
            x1="32"
            y1="0"
            x2="32"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient
            id={`me-card-${idSuffix}`}
            x1="14"
            y1="16"
            x2="50"
            y2="48"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" style={{ stopColor: 'var(--logo-light)' }} />
          </linearGradient>
        </defs>

        {/* Base squircle */}
        <rect width="64" height="64" rx="16" fill={`url(#me-bg-${idSuffix})`} />
        <rect width="64" height="32" rx="16" fill={`url(#me-sheen-${idSuffix})`} />

        {/* Back card accent */}
        <rect
          x="17"
          y="15"
          width="30"
          height="14"
          rx="5"
          transform="rotate(-8 17 15)"
          style={{ fill: 'var(--logo-accent)' }}
          fillOpacity="0.55"
        />

        {/* Front wallet body */}
        <rect
          x="12"
          y="22"
          width="40"
          height="28"
          rx="7.5"
          fill={`url(#me-card-${idSuffix})`}
        />

        {/* Stylized Rupee mark */}
        <path
          d="M21.5 30H31.5M21.5 34.5H31.5M24.2 30C27.2 30 28.8 31.8 28.8 34.5C28.8 37.2 27.1 38.8 23.2 38.8L29.6 44"
          style={{ stroke: 'var(--logo-mid)' }}
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Wallet clasp */}
        <rect
          x="39"
          y="31.5"
          width="13"
          height="9"
          rx="4.5"
          style={{ fill: 'var(--logo-mid)' }}
        />
        <circle cx="43.5" cy="36" r="2" style={{ fill: 'var(--logo-dot)' }} />

        {/* Subtle inner rim */}
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="15.25"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
