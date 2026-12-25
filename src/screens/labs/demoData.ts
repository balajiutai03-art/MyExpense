import type { CurrencyCode, Transaction } from '../../types/expense';

export type LabTabId =
  | 'tech_logos'
  | 'recurring'
  | 'goals'
  | 'receipts'
  | 'exports'
  | 'salary_planner'
  | 'theme_toggle'
  | 'sync';

export interface RecurringBill {
  id: string;
  name: string;
  emoji: string;
  amount: number;
  frequency: 'monthly' | 'weekly' | 'yearly';
  dueDay: number; // 1-31 for monthly/yearly, 1-7 for weekly
  categoryLabel: string;
  reminderEnabled: boolean;
  paidThisCycle: boolean;
  lastPaidDate?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  emoji: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string; // YYYY-MM-DD
  color: string; // Tailwind gradient classes
}

export interface ReceiptItem {
  id: string;
  title: string;
  amount: number;
  date: string;
  categoryLabel: string;
  warrantyUntil?: string;
  imageDataUrl?: string; // base64 from uploaded photo
  sampleAccent?: string; // fallback illustrated receipt card color when no photo uploaded
  merchant?: string;
}

export interface SyncDevice {
  id: string;
  name: string;
  kind: 'phone' | 'laptop' | 'tablet';
  lastActive: string;
  isCurrent?: boolean;
}

export interface SyncDemoState {
  autoSync: boolean;
  wifiOnly: boolean;
  encryptBackups: boolean;
  lastSyncedAt: string;
  devices: SyncDevice[];
}

export type SalaryBucket = 'needs' | 'wants' | 'savings';

export interface SalaryPlanItem {
  id: string;
  label: string;
  bucket: SalaryBucket;
  amount: number;
}

export interface SalaryPlannerState {
  monthlyIncome: number;
  needsPct: number;
  wantsPct: number;
  savingsPct: number;
  items: SalaryPlanItem[];
}

export interface FeatureLabState {
  recurring: RecurringBill[];
  goals: SavingsGoal[];
  receipts: ReceiptItem[];
  salaryPlanner: SalaryPlannerState;
  sync: SyncDemoState;
}

export const DEMO_LAB_STORAGE_KEY = 'my_expense_demo_lab_v1';

export function labId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const GOAL_COLORS = [
  { id: 'teal', label: 'Teal', classes: 'from-teal-500 to-emerald-600' },
  { id: 'blue', label: 'Ocean', classes: 'from-sky-500 to-blue-600' },
  { id: 'amber', label: 'Sunset', classes: 'from-amber-400 to-orange-500' },
  { id: 'rose', label: 'Rose', classes: 'from-rose-500 to-pink-600' },
  { id: 'indigo', label: 'Indigo', classes: 'from-indigo-500 to-violet-600' },
];

export const LAB_EMOJI_CHOICES = [
  '🏠', '📱', '📶', '🎬', '⚡', '🚗', '🏍️', '✈️', '🛡️', '🎓', '💍', '💻', '🏥', '🛒', '🎵', '🎯',
];

export function createInitialDemoState(): FeatureLabState {
  const now = new Date();
  const currentDay = now.getDate();
  return {
    recurring: [
      {
        id: 'rec_rent',
        name: 'House Rent',
        emoji: '🏠',
        amount: 12000,
        frequency: 'monthly',
        dueDay: Math.min(28, currentDay + 3 > 28 ? 5 : currentDay + 3),
        categoryLabel: 'Rent',
        reminderEnabled: true,
        paidThisCycle: false,
      },
      {
        id: 'rec_wifi',
        name: 'Home Fiber WiFi',
        emoji: '📶',
        amount: 799,
        frequency: 'monthly',
        dueDay: Math.min(28, currentDay + 1 > 28 ? 10 : currentDay + 1),
        categoryLabel: 'Internet',
        reminderEnabled: true,
        paidThisCycle: false,
      },
      {
        id: 'rec_recharge',
        name: 'Mobile Recharge',
        emoji: '📱',
        amount: 299,
        frequency: 'monthly',
        dueDay: 12,
        categoryLabel: 'Mobile',
        reminderEnabled: true,
        paidThisCycle: true,
        lastPaidDate: addDaysISO(-4),
      },
      {
        id: 'rec_emi',
        name: 'Bike EMI',
        emoji: '🏍️',
        amount: 3450,
        frequency: 'monthly',
        dueDay: 18,
        categoryLabel: 'EMI',
        reminderEnabled: true,
        paidThisCycle: false,
      },
      {
        id: 'rec_ott',
        name: 'Streaming Plan',
        emoji: '🎬',
        amount: 199,
        frequency: 'monthly',
        dueDay: 25,
        categoryLabel: 'Subscription',
        reminderEnabled: false,
        paidThisCycle: false,
      },
    ],
    goals: [
      {
        id: 'goal_emergency',
        name: 'Emergency Fund',
        emoji: '🛡️',
        targetAmount: 50000,
        savedAmount: 24500,
        targetDate: addDaysISO(180),
        color: 'from-teal-500 to-emerald-600',
      },
      {
        id: 'goal_trip',
        name: 'Manali Trip',
        emoji: '✈️',
        targetAmount: 25000,
        savedAmount: 11000,
        targetDate: addDaysISO(95),
        color: 'from-sky-500 to-blue-600',
      },
      {
        id: 'goal_phone',
        name: 'New Phone',
        emoji: '📱',
        targetAmount: 65000,
        savedAmount: 18500,
        targetDate: addDaysISO(240),
        color: 'from-indigo-500 to-violet-600',
      },
    ],
    receipts: [
      {
        id: 'rcpt_mixer',
        title: 'Mixer Grinder Warranty',
        merchant: 'Croma Electronics',
        amount: 3499,
        date: addDaysISO(-21),
        categoryLabel: 'Shopping',
        warrantyUntil: addDaysISO(344),
        sampleAccent: 'from-amber-500/15 to-orange-500/10',
      },
      {
        id: 'rcpt_helmet',
        title: 'Riding Helmet Bill',
        merchant: 'Rider Gear Hub',
        amount: 2150,
        date: addDaysISO(-8),
        categoryLabel: 'Vehicle',
        warrantyUntil: addDaysISO(172),
        sampleAccent: 'from-sky-500/15 to-blue-500/10',
      },
      {
        id: 'rcpt_pharmacy',
        title: 'Health Checkup Receipt',
        merchant: 'City Care Diagnostics',
        amount: 1450,
        date: addDaysISO(-3),
        categoryLabel: 'Health',
        sampleAccent: 'from-emerald-500/15 to-teal-500/10',
      },
    ],
    salaryPlanner: {
      monthlyIncome: 35000,
      needsPct: 50,
      wantsPct: 30,
      savingsPct: 20,
      items: [
        { id: 'sp_rent', label: 'Rent & Maintenance', bucket: 'needs', amount: 10000 },
        { id: 'sp_groceries', label: 'Groceries & Kitchen', bucket: 'needs', amount: 4500 },
        { id: 'sp_bills', label: 'Bills, Recharge & Fuel', bucket: 'needs', amount: 3000 },
        { id: 'sp_dining', label: 'Dining & Outing', bucket: 'wants', amount: 3500 },
        { id: 'sp_shopping', label: 'Shopping & Fun', bucket: 'wants', amount: 4000 },
        { id: 'sp_sip', label: 'SIP / Mutual Fund', bucket: 'savings', amount: 4000 },
        { id: 'sp_emergency', label: 'Emergency Fund', bucket: 'savings', amount: 3000 },
      ],
    },
    sync: {
      autoSync: true,
      wifiOnly: true,
      encryptBackups: true,
      lastSyncedAt: new Date(Date.now() - 1000 * 60 * 14).toISOString(),
      devices: [
        {
          id: 'dev_current',
          name: 'This Device (Web App)',
          kind: 'phone',
          lastActive: 'Active now',
          isCurrent: true,
        },
        {
          id: 'dev_laptop',
          name: 'Personal Laptop',
          kind: 'laptop',
          lastActive: '2 hours ago',
        },
      ],
    },
  };
}

export function loadDemoLabState(): FeatureLabState {
  try {
    const raw = localStorage.getItem(DEMO_LAB_STORAGE_KEY);
    if (!raw) return createInitialDemoState();
    const parsed = JSON.parse(raw) as Partial<FeatureLabState>;
    const fallback = createInitialDemoState();
    return {
      recurring: Array.isArray(parsed.recurring) ? parsed.recurring : fallback.recurring,
      goals: Array.isArray(parsed.goals) ? parsed.goals : fallback.goals,
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : fallback.receipts,
      salaryPlanner:
        parsed.salaryPlanner && typeof parsed.salaryPlanner === 'object'
          ? {
              ...fallback.salaryPlanner,
              ...parsed.salaryPlanner,
              items: Array.isArray(parsed.salaryPlanner.items)
                ? parsed.salaryPlanner.items
                : fallback.salaryPlanner.items,
            }
          : fallback.salaryPlanner,
      sync: parsed.sync && typeof parsed.sync === 'object' ? { ...fallback.sync, ...parsed.sync } : fallback.sync,
    };
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoLabState(state: FeatureLabState): void {
  try {
    localStorage.setItem(DEMO_LAB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function buildSampleTransactionsForExport(): Transaction[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'demo_exp_1',
      type: 'income',
      accountId: 'demo_acc_1',
      amount: 35000,
      title: 'Monthly Salary',
      category: 'salary',
      date: addDaysISO(-18),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_exp_2',
      type: 'expense',
      accountId: 'demo_acc_1',
      amount: 12000,
      title: 'House Rent',
      category: 'rent',
      date: addDaysISO(-16),
      note: 'Demo sample entry',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_exp_3',
      type: 'expense',
      accountId: 'demo_acc_1',
      amount: 2450,
      title: 'Monthly Groceries',
      category: 'groceries',
      date: addDaysISO(-11),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_exp_4',
      type: 'expense',
      accountId: 'demo_acc_1',
      amount: 680,
      title: 'Fuel Refill',
      category: 'fuel',
      date: addDaysISO(-7),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo_exp_5',
      type: 'expense',
      accountId: 'demo_acc_1',
      amount: 420,
      title: 'Dinner Outside',
      category: 'food',
      date: addDaysISO(-2),
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
}

export function downloadTransactionsCsv(
  rows: Transaction[],
  fileName: string,
  currency: CurrencyCode,
): void {
  const header = ['Date', 'Type', 'Title', 'Category', `Amount (${currency})`, 'Note'];
  const lines = [
    header.join(','),
    ...rows.map((tx) =>
      [
        tx.date,
        tx.type,
        escapeCsvCell(tx.title),
        escapeCsvCell(String(tx.category)),
        String(tx.amount),
        escapeCsvCell(tx.note ?? ''),
      ].join(','),
    ),
  ];
  const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printTransactionsReport(
  rows: Transaction[],
  title: string,
  rangeLabel: string,
  formatAmount: (amount: number) => string,
): void {
  const totalExpense = rows
    .filter((tx) => tx.type === 'expense')
    .reduce((acc, tx) => acc + tx.amount, 0);
  const totalIncome = rows
    .filter((tx) => tx.type === 'income')
    .reduce((acc, tx) => acc + tx.amount, 0);
  const net = totalIncome - totalExpense;

  const esc = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const bodyRows = rows
    .map(
      (tx) => `
      <tr>
        <td>${esc(tx.date)}</td>
        <td>${esc(tx.type.toUpperCase())}</td>
        <td>${esc(tx.title)}</td>
        <td>${esc(String(tx.category))}</td>
        <td style="text-align:right;font-variant-numeric:tabular-nums;">${
          tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''
        }${esc(formatAmount(tx.amount))}</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #0f172a; }
    h1 { margin: 0 0 4px; font-size: 22px; }
    .meta { color: #64748b; font-size: 13px; margin-bottom: 24px; }
    .summary { display: flex; gap: 16px; margin-bottom: 24px; }
    .box { flex: 1; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 14px; }
    .label { font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
    .val { font-size: 18px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; text-align: left; }
    th { background: #f8fafc; font-weight: 600; color: #475569; }
    @media print { body { padding: 16px; } }
  </style>
</head>
<body>
  <h1>${esc(title)}</h1>
  <div class="meta">${esc(rangeLabel)} · ${rows.length} entries · Generated on ${esc(todayISO())}</div>
  <div class="summary">
    <div class="box"><div class="label">Total Income</div><div class="val">${esc(formatAmount(totalIncome))}</div></div>
    <div class="box"><div class="label">Total Expense</div><div class="val">${esc(formatAmount(totalExpense))}</div></div>
    <div class="box"><div class="label">Net Balance</div><div class="val">${esc(formatAmount(net))}</div></div>
  </div>
  <table>
    <thead>
      <tr><th>Date</th><th>Type</th><th>Title</th><th>Category</th><th style="text-align:right;">Amount</th></tr>
    </thead>
    <tbody>${bodyRows || '<tr><td colspan="5" style="text-align:center;color:#64748b;">No entries in selected range.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) document.body.removeChild(iframe);
      }, 1500);
    }
  };
}
