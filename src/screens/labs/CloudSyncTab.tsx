import { useState } from 'react';
import { Cloud, Laptop, Plus, RefreshCw, Smartphone, Tablet, Trash2 } from 'lucide-react';
import { labId, type SyncDemoState, type SyncDevice } from './demoData';

interface CloudSyncTabProps {
  sync: SyncDemoState;
  realTxCount: number;
  realAccountCount: number;
  onChange: (next: SyncDemoState) => void;
  onNotify: (msg: string) => void;
}

export function CloudSyncTab({
  sync,
  realTxCount,
  realAccountCount,
  onChange,
  onNotify,
}: CloudSyncTabProps) {
  const [syncing, setSyncing] = useState(false);

  const handleSyncNow = () => {
    if (syncing) return;
    setSyncing(true);
    window.setTimeout(() => {
      onChange({
        ...sync,
        lastSyncedAt: new Date().toISOString(),
      });
      setSyncing(false);
      onNotify('Demo sync completed (local preview only).');
    }, 650);
  };

  const handleAddDevice = () => {
    const num = sync.devices.length + 1;
    const newDev: SyncDevice = {
      id: labId('dev'),
      name: `Demo Device ${num}`,
      kind: num % 2 === 0 ? 'tablet' : 'phone',
      lastActive: 'Just linked (preview)',
    };
    onChange({ ...sync, devices: [...sync.devices, newDev] });
    onNotify(`Added preview device "${newDev.name}".`);
  };

  const handleRemoveDevice = (id: string) => {
    onChange({
      ...sync,
      devices: sync.devices.filter((d) => d.id !== id || d.isCurrent),
    });
    onNotify('Removed device from preview.');
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const DeviceIcon = (kind: SyncDevice['kind']) => {
    if (kind === 'laptop') return Laptop;
    if (kind === 'tablet') return Tablet;
    return Smartphone;
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Cloud className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Cloud Sync Preview (Demo)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Last preview sync: {formatTime(sync.lastSyncedAt)} · {realAccountCount} accounts ·{' '}
              {realTxCount} transactions ready
            </p>
            <p className="text-[11px] text-amber-700 dark:text-amber-400 mt-1.5">
              This is a local preview only. No data leaves your device until real cloud sync is connected.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={syncing}
          className="min-h-[44px] px-5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-70 text-white text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Now'}</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800">
        {(
          [
            {
              key: 'autoSync' as const,
              title: 'Auto-Sync Changes',
              desc: 'Keep new expenses synced automatically in the background.',
            },
            {
              key: 'wifiOnly' as const,
              title: 'Sync on Wi-Fi Only',
              desc: 'Avoid using mobile data when syncing large receipt photos.',
            },
            {
              key: 'encryptBackups' as const,
              title: 'Encrypted Cloud Backups',
              desc: 'Protect synced records with a private recovery passphrase.',
            },
          ] as const
        ).map((row) => (
          <div key={row.key} className="p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{row.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{row.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={sync[row.key]}
              onClick={() => onChange({ ...sync, [row.key]: !sync[row.key] })}
              className={`relative w-12 h-7 rounded-full transition-colors cursor-pointer shrink-0 ${
                sync[row.key] ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  sync[row.key] ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">Linked Devices</h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Manage which devices can access your synced account.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAddDevice}
            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Preview</span>
          </button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {sync.devices.map((dev) => {
            const Icon = DeviceIcon(dev.kind);
            return (
              <div key={dev.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {dev.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {dev.lastActive}
                    </p>
                  </div>
                </div>
                {!dev.isCurrent && (
                  <button
                    type="button"
                    onClick={() => handleRemoveDevice(dev.id)}
                    aria-label={`Remove ${dev.name}`}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
