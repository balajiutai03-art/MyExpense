interface TechStack3DLogosProps {
  compact?: boolean;
}

export function TechStack3DLogos({ compact = false }: TechStack3DLogosProps) {
  const tileSize = compact ? 'w-11 h-11 rounded-[14px]' : 'w-13 h-13 rounded-2xl';
  const iconSize = compact ? 'w-6 h-6' : 'w-7 h-7';

  return (
    <div
      className={`flex items-center justify-center ${compact ? 'gap-4' : 'gap-5'}`}
      aria-label="Technologies: HTML, Python, Kotlin"
    >
      {/* HTML5 3D Badge */}
      <div className="group flex flex-col items-center gap-2 select-none">
        <div
          className={`relative ${tileSize} flex items-center justify-center bg-gradient-to-b from-[#FF7A45] via-[#F16529] to-[#D4401B] border border-white/30 shadow-[0_5px_0_#A32C10,0_12px_22px_-6px_rgba(228,77,38,0.55)] transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-[-4deg] active:translate-y-0.5 active:shadow-[0_2px_0_#A32C10,0_6px_12px_-4px_rgba(228,77,38,0.45)]`}
          style={{ transform: 'perspective(300px) rotateX(8deg)' }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-gradient-to-b from-white/45 to-transparent"
          />
          <svg
            viewBox="0 0 32 32"
            className={`relative z-10 ${iconSize} drop-shadow-[0_2px_2px_rgba(0,0,0,0.22)]`}
            aria-hidden="true"
          >
            <path
              fill="#FFFFFF"
              d="M5.5 4l1.9 21.4L16 28l8.6-2.6L26.5 4H5.5z"
              fillOpacity="0.18"
            />
            <path
              fill="#FFFFFF"
              d="M22.7 10.6H12.1l.25 3h10.1l-.77 8.4L16 23.6l-5.68-1.6-.39-4.35h2.9l.2 2.2 2.97.81 2.97-.81.31-3.45H9.65L8.92 7.8h14.04l-.26 2.8z"
            />
          </svg>
        </div>
        <span className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-slate-400">
          HTML
        </span>
      </div>

      {/* Python 3D Badge */}
      <div className="group flex flex-col items-center gap-2 select-none">
        <div
          className={`relative ${tileSize} flex items-center justify-center bg-gradient-to-b from-[#2B4C7E] via-[#1E3A5F] to-[#132640] border border-white/25 shadow-[0_5px_0_#0D1B2E,0_12px_22px_-6px_rgba(30,58,95,0.55)] transition-transform duration-200 group-hover:-translate-y-1.5 active:translate-y-0.5 active:shadow-[0_2px_0_#0D1B2E,0_6px_12px_-4px_rgba(30,58,95,0.45)]`}
          style={{ transform: 'perspective(300px) rotateX(8deg)' }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-gradient-to-b from-white/32 to-transparent"
          />
          <svg
            viewBox="0 0 32 32"
            className={`relative z-10 ${iconSize} drop-shadow-[0_2px_2px_rgba(0,0,0,0.3)]`}
            aria-hidden="true"
          >
            <path
              fill="#4B8BBE"
              d="M15.88 4c-6.08 0-5.7 2.63-5.7 2.63l.01 2.73h5.8v.82H7.88S4 9.74 4 15.86s3.39 5.9 3.39 5.9h2.02v-2.84s-.11-3.39 3.33-3.39h5.74s3.22.05 3.22-3.12V7.22S22.19 4 15.88 4zm-3.19 1.85a1.04 1.04 0 1 1 0 2.08 1.04 1.04 0 0 1 0-2.08z"
            />
            <path
              fill="#FFD43B"
              d="M16.12 28c6.08 0 5.7-2.63 5.7-2.63l-.01-2.73h-5.8v-.82h8.11S28 22.26 28 16.14s-3.39-5.9-3.39-5.9h-2.02v2.84s.11 3.39-3.33 3.39h-5.74s-3.22-.05-3.22 3.12v5.19S9.81 28 16.12 28zm3.19-1.85a1.04 1.04 0 1 1 0-2.08 1.04 1.04 0 0 1 0 2.08z"
            />
          </svg>
        </div>
        <span className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-slate-400">
          Python
        </span>
      </div>

      {/* Kotlin 3D Badge */}
      <div className="group flex flex-col items-center gap-2 select-none">
        <div
          className={`relative ${tileSize} flex items-center justify-center bg-gradient-to-br from-[#9D6BFF] via-[#7F52FF] to-[#E44857] border border-white/30 shadow-[0_5px_0_#5328B8,0_12px_22px_-6px_rgba(127,82,255,0.55)] transition-transform duration-200 group-hover:-translate-y-1 group-hover:rotate-[4deg] active:translate-y-0.5 active:shadow-[0_2px_0_#5328B8,0_6px_12px_-4px_rgba(127,82,255,0.45)]`}
          style={{ transform: 'perspective(300px) rotateX(8deg)' }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1.5 top-1 h-2.5 rounded-full bg-gradient-to-b from-white/42 to-transparent"
          />
          <svg
            viewBox="0 0 32 32"
            className={`relative z-10 ${iconSize} drop-shadow-[0_2px_2px_rgba(0,0,0,0.25)]`}
            aria-hidden="true"
          >
            <path fill="#FFFFFF" d="M26 26H6V6h20L16 16l10 10z" />
          </svg>
        </div>
        <span className="text-[11px] font-semibold tracking-tight text-slate-600 dark:text-slate-400">
          Kotlin
        </span>
      </div>
    </div>
  );
}
