import { useRef, useState } from 'react';
import { Camera, FileText, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import type { CurrencyCode } from '../../types/expense';
import { labId, todayISO, type ReceiptItem } from './demoData';

interface ReceiptsTabProps {
  items: ReceiptItem[];
  currency: CurrencyCode;
  onChange: (next: ReceiptItem[]) => void;
  onNotify: (msg: string) => void;
}

const MAX_UPLOAD_BYTES = 1_500_000;

export function ReceiptsTab({ items, currency, onChange, onNotify }: ReceiptsTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [categoryLabel, setCategoryLabel] = useState('Shopping');
  const [warrantyUntil, setWarrantyUntil] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [previewItem, setPreviewItem] = useState<ReceiptItem | null>(null);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WebP).');
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Image too large for browser demo storage (keep under 1.5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const num = Number(amount);
    if (!trimmed) {
      setError('Enter a receipt or bill title.');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid amount.');
      return;
    }
    const created: ReceiptItem = {
      id: labId('rcpt'),
      title: trimmed,
      merchant: merchant.trim() || undefined,
      amount: num,
      date: date || todayISO(),
      categoryLabel: categoryLabel.trim() || 'Other',
      warrantyUntil: warrantyUntil || undefined,
      imageDataUrl,
      sampleAccent: 'from-teal-500/15 to-emerald-500/10',
    };
    onChange([created, ...items]);
    setTitle('');
    setMerchant('');
    setAmount('');
    setWarrantyUntil('');
    setImageDataUrl(undefined);
    if (fileRef.current) fileRef.current.value = '';
    setError('');
    setFormOpen(false);
    onNotify(`Saved receipt "${trimmed}" (demo).`);
  };

  const handleDelete = (id: string) => {
    onChange(items.filter((i) => i.id !== id));
    if (previewItem?.id === id) setPreviewItem(null);
    onNotify('Receipt removed.');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Receipt &amp; Bill Vault</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Attach a bill photo with warranty expiry date.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className="min-h-[44px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {formOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{formOpen ? 'Close' : 'Attach Bill'}</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-4 sm:p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Bill Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Earbuds Warranty Bill"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Store / Merchant</span>
              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="e.g. Amazon / Reliance"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Amount</span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="2499"
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Bill Date</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Category</span>
              <input
                type="text"
                value={categoryLabel}
                onChange={(e) => setCategoryLabel(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Warranty Until (optional)</span>
              <input
                type="date"
                value={warrantyUntil}
                onChange={(e) => setWarrantyUntil(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-slate-50 dark:bg-[#1B222D] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Receipt Photo (optional)
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{imageDataUrl ? 'Change Photo' : 'Capture / Upload Photo'}</span>
              </button>
              {imageDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setImageDataUrl(undefined);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Remove photo
                </button>
              )}
            </div>
            {imageDataUrl && (
              <div className="mt-2 w-40 h-28 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
                <img
                  src={imageDataUrl}
                  alt="Selected receipt preview"
                  className="w-full h-full object-cover"
                />
              </div>
            )}
          </div>

          {error && <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold cursor-pointer"
            >
              Save Receipt
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 overflow-hidden flex flex-col"
          >
            <button
              type="button"
              onClick={() => setPreviewItem(item)}
              className="relative h-36 w-full text-left overflow-hidden cursor-pointer group"
            >
              {item.imageDataUrl ? (
                <img
                  src={item.imageDataUrl}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                />
              ) : (
                <div
                  className={`w-full h-full bg-gradient-to-br ${
                    item.sampleAccent ?? 'from-slate-200/60 to-slate-100'
                  } dark:from-slate-800 dark:to-slate-900 p-4 flex flex-col justify-between`}
                >
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <FileText className="w-5 h-5" />
                    <span className="text-[11px] font-medium">Sample Bill</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-3/4 rounded-full bg-slate-900/10 dark:bg-white/10" />
                    <div className="h-2 w-1/2 rounded-full bg-slate-900/10 dark:bg-white/10" />
                    <div className="flex items-center justify-between pt-2 border-t border-dashed border-slate-900/15 dark:border-white/15">
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate">
                        {item.merchant ?? item.categoryLabel}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
                        {formatCurrency(item.amount, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </button>

            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </h4>
                  <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                    {formatCurrency(item.amount, currency)}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {item.categoryLabel} · {item.date}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {item.warrantyUntil ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 dark:text-teal-400">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    Warranty till {item.warrantyUntil}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">No warranty date</span>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Receipt preview"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {previewItem.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {previewItem.date} · {formatCurrency(previewItem.amount, currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Close preview"
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              {previewItem.imageDataUrl ? (
                <img
                  src={previewItem.imageDataUrl}
                  alt={previewItem.title}
                  className="w-full max-h-[60vh] object-contain rounded-xl bg-slate-100 dark:bg-slate-900"
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 space-y-3 bg-slate-50 dark:bg-slate-900/60">
                  <div className="text-center pb-3 border-b border-dashed border-slate-300 dark:border-slate-700">
                    <p className="text-base font-bold text-slate-900 dark:text-white">
                      {previewItem.merchant ?? 'Merchant Receipt'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {previewItem.date}
                    </p>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-300">{previewItem.title}</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(previewItem.amount, currency)}
                    </span>
                  </div>
                  {previewItem.warrantyUntil && (
                    <p className="text-xs text-teal-700 dark:text-teal-400 pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
                      Warranty valid until {previewItem.warrantyUntil}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
