interface CategoryBadgeProps {
  emoji: string;
  iconBg: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  selected?: boolean;
  className?: string;
  ariaHidden?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<CategoryBadgeProps['size']>, string> = {
  xs: 'w-8 h-8 rounded-[10px] text-[17px]',
  sm: 'w-9 h-9 rounded-[12px] text-[19px]',
  md: 'w-10 h-10 rounded-[13px] text-[21px]',
  lg: 'w-11 h-11 rounded-[14px] text-[23px]',
  xl: 'w-12 h-12 rounded-[16px] text-[26px]',
};

export function CategoryBadge({
  emoji,
  iconBg,
  size = 'lg',
  selected = false,
  className = '',
  ariaHidden = true,
}: CategoryBadgeProps) {
  return (
    <div
      className={`${SIZE_CLASSES[size]} ${iconBg} emoji-squircle flex items-center justify-center shrink-0 ring-1 ring-inset ${
        selected
          ? 'ring-teal-500/45 dark:ring-teal-400/50 scale-105'
          : 'ring-black/[0.045] dark:ring-white/[0.08]'
      } transition-transform duration-150 ${className}`}
      aria-hidden={ariaHidden}
    >
      <span className="emoji-apple relative z-10 leading-none select-none">{emoji}</span>
    </div>
  );
}
