import { Plus, Utensils, Car, ShoppingBag, ShieldCheck, Download, Upload, Bot, Mic, Tags, Sparkles } from 'lucide-react';

export function AddExpenseIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto py-1 sm:py-2" aria-hidden="true">
      <div className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
          <div className="h-6 w-6 rounded-lg bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center">
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800/80 px-3.5 py-2.5 sm:py-3 mb-2.5">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
            Amount
          </div>
          <div className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            ₹450
          </div>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800/80 px-3.5 py-2.5 mb-3">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
            Title
          </div>
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Lunch with friends
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col items-center justify-center py-2 rounded-xl bg-teal-700 dark:bg-teal-600 text-white">
            <Utensils className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-medium">Food</span>
          </div>
          <div className="flex flex-col items-center justify-center py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <Car className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-medium">Travel</span>
          </div>
          <div className="flex flex-col items-center justify-center py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <ShoppingBag className="w-4 h-4 mb-1" />
            <span className="text-[11px] font-medium">Shop</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DashboardSummaryIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto py-1 sm:py-2" aria-hidden="true">
      <div className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3">
        <div className="rounded-2xl bg-teal-700 dark:bg-teal-800/90 text-white p-3.5 sm:p-4">
          <div className="text-[11px] font-medium text-teal-100 tracking-wide mb-1">
            This Month&apos;s Expense
          </div>
          <div className="font-display text-2xl sm:text-3xl font-bold tabular-nums mb-0.5">
            ₹18,640
          </div>
          <div className="text-xs text-teal-100/90">December 2026</div>
        </div>

        <div className="space-y-2 px-1">
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-50 dark:bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                <Utensils className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Groceries</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Food · Today</div>
              </div>
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              ₹1,280
            </div>
          </div>
          <div className="h-px bg-slate-100 dark:bg-slate-800" />
          <div className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <Car className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Metro Card</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Travel · Yesterday</div>
              </div>
            </div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
              ₹500
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BackupIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto py-1 sm:py-2" aria-hidden="true">
      <div className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Stored on Your Device
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Private local backup files
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
            <div className="flex items-center gap-3">
              <Download className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Export JSON Backup
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">.json</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
            <div className="flex items-center gap-3">
              <Upload className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Restore Backup File
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Safe</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AIAssistantIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto py-1 sm:py-2" aria-hidden="true">
      <div className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl hero-card text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              AI Voice Assistant
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              English, Hindi &amp; Hinglish
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200/60 dark:border-teal-500/25 p-3">
          <div className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 uppercase tracking-wide mb-1">
            Voice Command
          </div>
          <div className="text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 italic">
            &ldquo;Aaj food me 250 rupaye kharch kiye&rdquo;
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-teal-700 text-white flex items-center justify-center">
              <Mic className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Auto-save on pause
            </span>
          </div>
          <span className="text-[11px] font-bold text-teal-700 dark:text-teal-400">Instant</span>
        </div>
      </div>
    </div>
  );
}

export function CategoryManagementIllustration() {
  return (
    <div className="relative w-full max-w-[280px] mx-auto py-1 sm:py-2" aria-hidden="true">
      <div className="rounded-3xl bg-white dark:bg-[#171B22] border border-slate-200/80 dark:border-slate-800 shadow-[0_14px_38px_-14px_rgba(15,23,42,0.12)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.45)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3 pb-2.5 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0">
            <Tags className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Manage Categories
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Add, edit &amp; delete categories
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Custom Categories
              </span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Active</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-slate-50 dark:bg-[#10141A] border border-slate-100 dark:border-slate-800 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Icons &amp; Colors
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Customizable</span>
          </div>
        </div>
      </div>
    </div>
  );
}
