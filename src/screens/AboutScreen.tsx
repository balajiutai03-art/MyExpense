import { DeveloperAvatar } from '../components/DeveloperAvatar';

export function AboutScreen() {
  return (
    <div className="animate-view-enter min-h-[55vh] flex flex-col items-center justify-center text-center px-6">
      <div className="mb-5">
        <DeveloperAvatar size="xl" />
      </div>
      <p className="font-display text-lg font-bold text-slate-900 dark:text-white tracking-tight">
        Developed by Raj
      </p>
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
        R.A. Joshi
      </p>
    </div>
  );
}
