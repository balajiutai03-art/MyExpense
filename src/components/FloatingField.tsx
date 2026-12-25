import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export type FloatingAccent = 'teal' | 'emerald' | 'sky';

const ACCENT_BORDER: Record<FloatingAccent, string> = {
  teal: 'border-teal-600 dark:border-teal-400 ring-3 ring-teal-500/15',
  emerald: 'border-emerald-600 dark:border-emerald-400 ring-3 ring-emerald-500/15',
  sky: 'border-sky-600 dark:border-sky-400 ring-3 ring-sky-500/15',
};

const ACCENT_LABEL: Record<FloatingAccent, string> = {
  teal: 'text-teal-700 dark:text-teal-400',
  emerald: 'text-emerald-700 dark:text-emerald-400',
  sky: 'text-sky-700 dark:text-sky-400',
};

interface FloatingInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'placeholder' | 'prefix'> {
  id: string;
  label: string;
  value: string;
  error?: boolean;
  accent?: FloatingAccent;
  prefix?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightAction?: React.ReactNode;
  labelBgClass?: string;
  surfaceClass?: string;
  inputClassName?: string;
}

export function FloatingInput({
  id,
  label,
  value,
  error = false,
  accent = 'teal',
  prefix,
  leftIcon,
  rightAction,
  labelBgClass = 'bg-white dark:bg-[#14181F]',
  surfaceClass = 'bg-white dark:bg-[#14181F]',
  inputClassName = '',
  type = 'text',
  onFocus,
  onBlur,
  ...rest
}: FloatingInputProps) {
  const [focused, setFocused] = useState(false);
  const hasValue = value.length > 0;
  const alwaysFloat = type === 'date';
  const isFloating = focused || hasValue || alwaysFloat;

  const borderStateClass = error
    ? focused
      ? 'border-rose-500 dark:border-rose-400 ring-3 ring-rose-500/15'
      : 'border-rose-400 dark:border-rose-500'
    : focused
      ? ACCENT_BORDER[accent]
      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700';

  const labelColorClass = error
    ? 'text-rose-600 dark:text-rose-400'
    : focused
      ? ACCENT_LABEL[accent]
      : isFloating
        ? 'text-slate-600 dark:text-slate-300'
        : 'text-slate-400 dark:text-slate-500';

  const leftPad = leftIcon ? 'pl-11' : prefix ? 'pl-9' : 'pl-4';
  const rightPad = rightAction ? 'pr-11' : 'pr-4';
  const restingLeft = leftIcon ? 'left-11' : 'left-4';

  return (
    <div className="relative">
      {leftIcon && (
        <span
          aria-hidden="true"
          className={`absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10 transition-colors ${
            focused ? ACCENT_LABEL[accent] : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {leftIcon}
        </span>
      )}

      {prefix && (
        <span
          aria-hidden="true"
          className={`absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-bold pointer-events-none z-10 transition-opacity duration-150 ${
            isFloating ? 'opacity-100' : 'opacity-0'
          } ${focused ? ACCENT_LABEL[accent] : 'text-slate-500 dark:text-slate-400'}`}
        >
          {prefix}
        </span>
      )}

      <input
        id={id}
        type={type}
        value={value}
        placeholder=""
        aria-invalid={error || undefined}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`w-full h-[52px] ${leftPad} ${rightPad} rounded-2xl border-[1.5px] text-[15px] text-slate-900 dark:text-white focus:outline-none transition-all ${surfaceClass} ${borderStateClass} ${inputClassName}`}
        {...rest}
      />

      <label
        htmlFor={id}
        className={`pointer-events-none select-none absolute z-10 transition-all duration-200 ease-out leading-none whitespace-nowrap max-w-[calc(100%-2rem)] truncate ${
          isFloating
            ? `top-0 -translate-y-1/2 left-3.5 px-1.5 text-[11.5px] font-semibold tracking-[0.01em] rounded-xs ${labelBgClass}`
            : `top-1/2 -translate-y-1/2 ${restingLeft} text-[14.5px] font-medium`
        } ${labelColorClass}`}
      >
        {label}
      </label>

      {rightAction && (
        <div className="absolute right-2 top-1/2 -translate-y-1/2 z-10">{rightAction}</div>
      )}
    </div>
  );
}

interface FloatingTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'placeholder'> {
  id: string;
  label: string;
  value: string;
  error?: boolean;
  accent?: FloatingAccent;
  labelBgClass?: string;
  surfaceClass?: string;
}

export function FloatingTextarea({
  id,
  label,
  value,
  error = false,
  accent = 'teal',
  labelBgClass = 'bg-white dark:bg-[#14181F]',
  surfaceClass = 'bg-white dark:bg-[#14181F]',
  className = '',
  rows = 2,
  onFocus,
  onBlur,
  ...rest
}: FloatingTextareaProps) {
  const [focused, setFocused] = useState(false);
  const isFloating = focused || value.length > 0;

  const borderStateClass = error
    ? focused
      ? 'border-rose-500 dark:border-rose-400 ring-3 ring-rose-500/15'
      : 'border-rose-400 dark:border-rose-500'
    : focused
      ? ACCENT_BORDER[accent]
      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700';

  const labelColorClass = error
    ? 'text-rose-600 dark:text-rose-400'
    : focused
      ? ACCENT_LABEL[accent]
      : isFloating
        ? 'text-slate-600 dark:text-slate-300'
        : 'text-slate-400 dark:text-slate-500';

  return (
    <div className="relative">
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder=""
        aria-invalid={error || undefined}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`w-full px-4 py-3.5 rounded-2xl border-[1.5px] text-[15px] text-slate-900 dark:text-white focus:outline-none transition-all resize-none ${surfaceClass} ${borderStateClass} ${className}`}
        {...rest}
      />

      <label
        htmlFor={id}
        className={`pointer-events-none select-none absolute z-10 transition-all duration-200 ease-out leading-none whitespace-nowrap max-w-[calc(100%-2rem)] truncate ${
          isFloating
            ? `top-0 -translate-y-1/2 left-3.5 px-1.5 text-[11.5px] font-semibold tracking-[0.01em] rounded-xs ${labelBgClass}`
            : 'top-4 left-4 text-[14.5px] font-medium'
        } ${labelColorClass}`}
      >
        {label}
      </label>
    </div>
  );
}

interface FloatingSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  error?: boolean;
  accent?: FloatingAccent;
  labelBgClass?: string;
  surfaceClass?: string;
  children: React.ReactNode;
}

export function FloatingSelect({
  id,
  label,
  error = false,
  accent = 'teal',
  labelBgClass = 'bg-white dark:bg-[#14181F]',
  surfaceClass = 'bg-white dark:bg-[#14181F]',
  className = '',
  onFocus,
  onBlur,
  children,
  ...rest
}: FloatingSelectProps) {
  const [focused, setFocused] = useState(false);

  const borderStateClass = error
    ? focused
      ? 'border-rose-500 dark:border-rose-400 ring-3 ring-rose-500/15'
      : 'border-rose-400 dark:border-rose-500'
    : focused
      ? ACCENT_BORDER[accent]
      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700';

  const labelColorClass = error
    ? 'text-rose-600 dark:text-rose-400'
    : focused
      ? ACCENT_LABEL[accent]
      : 'text-slate-600 dark:text-slate-300';

  return (
    <div className="relative">
      <select
        id={id}
        aria-invalid={error || undefined}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`w-full h-[52px] pl-4 pr-10 rounded-2xl border-[1.5px] text-[14.5px] font-medium text-slate-900 dark:text-white focus:outline-none transition-all appearance-none cursor-pointer ${surfaceClass} ${borderStateClass} ${className}`}
        {...rest}
      >
        {children}
      </select>

      <label
        htmlFor={id}
        className={`pointer-events-none select-none absolute z-10 top-0 -translate-y-1/2 left-3.5 px-1.5 text-[11.5px] font-semibold tracking-[0.01em] leading-none rounded-xs transition-colors whitespace-nowrap max-w-[calc(100%-2.5rem)] truncate ${labelBgClass} ${labelColorClass}`}
      >
        {label}
      </label>

      <ChevronDown
        aria-hidden="true"
        className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
      />
    </div>
  );
}
