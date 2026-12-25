import { useState } from 'react';

export const DEVELOPER_PHOTO_URL =
  '/assets/aistudio/Gemini_Generated_Image_6ro4tx6ro4tx6ro4_b8788791.png';

interface DeveloperAvatarProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DeveloperAvatarProps['size']>, string> = {
  sm: 'w-8 h-8 ring-2',
  md: 'w-20 h-20 ring-[3px]',
  lg: 'w-24 h-24 ring-4',
  xl: 'w-28 h-28 ring-4',
};

export function DeveloperAvatar({ size = 'lg', className = '' }: DeveloperAvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`${SIZE_CLASSES[size]} rounded-full overflow-hidden shrink-0 bg-sky-100 dark:bg-slate-800 ring-white dark:ring-[#14181F] shadow-[0_12px_28px_-8px_var(--logo-shadow)] flex items-center justify-center select-none ${className}`}
    >
      {failed ? (
        <span className="font-display font-bold text-teal-700 dark:text-teal-300 text-sm">
          RJ
        </span>
      ) : (
        <img
          src={DEVELOPER_PHOTO_URL}
          alt="Raj (R.A. Joshi)"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover object-[50%_0%] scale-[1.38] origin-[50%_12%]"
        />
      )}
    </div>
  );
}
