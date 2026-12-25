import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Music,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingDown,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PrivacyPinModal } from '../components/PrivacyPinModal';
import { isVibrationSupported, triggerHaptic } from '../lib/haptics';
import {
  getDeviceNotificationPermission,
  requestDeviceNotificationPermission,
  showDeviceNotification,
  type DeviceNotificationPermission,
} from '../lib/deviceNotifications';
import {
  DEFAULT_SOUND_MAP,
  playSound,
  playSoundPreset,
  SOUND_EVENTS,
  SOUND_PRESET_MAP,
  SOUND_PRESETS,
} from '../lib/sounds';
import type { AppSettings, AppSoundEffect, SoundPresetId } from '../types/expense';

interface ConfigurationScreenProps {
  settings: AppSettings;
  onUpdateSettings: (partial: Partial<AppSettings>) => void;
  onTogglePrivacy?: () => void;
  onResetApp: () => void;
}

const EVENT_ICONS: Record<
  AppSoundEffect,
  { icon: typeof Volume2; iconBg: string; iconColor: string }
> = {
  expense: {
    icon: TrendingDown,
    iconBg: 'bg-teal-50 dark:bg-teal-500/15',
    iconColor: 'text-teal-700 dark:text-teal-400',
  },
  income: {
    icon: ArrowUpRight,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
  },
  transfer: {
    icon: ArrowLeftRight,
    iconBg: 'bg-sky-50 dark:bg-sky-500/15',
    iconColor: 'text-sky-600 dark:text-sky-400',
  },
  notification: {
    icon: Bell,
    iconBg: 'bg-violet-50 dark:bg-violet-500/15',
    iconColor: 'text-violet-600 dark:text-violet-400',
  },
  success: {
    icon: CheckCircle2,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
  },
  delete: {
    icon: Trash2,
    iconBg: 'bg-rose-50 dark:bg-rose-500/15',
    iconColor: 'text-rose-600 dark:text-rose-400',
  },
  error: {
    icon: AlertTriangle,
    iconBg: 'bg-amber-50 dark:bg-amber-500/15',
    iconColor: 'text-amber-600 dark:text-amber-400',
  },
};

interface ConfigToggleRowProps {
  icon: typeof Sparkles;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}

function ConfigToggleRow({
  icon: Icon,
  title,
  description,
  enabled,
  onToggle,
}: ConfigToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={onToggle}
      className="w-full min-h-[76px] px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors cursor-pointer"
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
            enabled
              ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400'
              : 'bg-slate-100 dark:bg-slate-800/90 text-slate-400 dark:text-slate-500'
          }`}
        >
          <Icon className="w-[19px] h-[19px]" strokeWidth={2.1} />
        </div>
        <div className="min-w-0">
          <span className="block text-[15px] font-semibold text-slate-900 dark:text-white leading-tight">
            {title}
          </span>
          <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {description}
          </span>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`relative w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors duration-200 ${
          enabled ? 'bg-teal-700 dark:bg-teal-500' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
            enabled ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </span>
    </button>
  );
}

export function ConfigurationScreen({
  settings,
  onUpdateSettings,
  onTogglePrivacy,
  onResetApp,
}: ConfigurationScreenProps) {
  const animationsEnabled = settings.animationsEnabled !== false;
  const amountSuggestionsEnabled = settings.amountSuggestionsEnabled === true;
  const soundEnabled = settings.soundEnabled !== false;
  const vibrationEnabled = settings.vibrationEnabled !== false;
  const deviceNotificationsEnabled = settings.deviceNotificationsEnabled !== false;
  const launchAnimationEnabled = settings.launchAnimationEnabled !== false;
  const pinLockEnabled = settings.pinLockEnabled === true;
  const biometricLockEnabled = settings.biometricLockEnabled === true;
  const privacyModeEnabled = settings.privacyModeEnabled === true;
  const privacyMaskStyle = settings.privacyMaskStyle === 'blur' ? 'blur' : 'dots';
  const privacyAutoHideOnOpen = settings.privacyAutoHideOnOpen === true;
  const privacyPinLockEnabled =
    settings.privacyPinLockEnabled === true &&
    Boolean(settings.privacyPin && /^\d{4,6}$/.test(settings.privacyPin));

  const [deviceNotifPermission, setDeviceNotifPermission] =
    useState<DeviceNotificationPermission>(() => getDeviceNotificationPermission());
  const [deviceNotifFeedback, setDeviceNotifFeedback] = useState<string | null>(null);
  const [activeSoundTab, setActiveSoundTab] = useState<AppSoundEffect>('expense');
  const [previewingPreset, setPreviewingPreset] = useState<SoundPresetId | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState(settings.appPin ?? '');
  const [pinError, setPinError] = useState<string | null>(null);

  const [showPrivacyPinSetup, setShowPrivacyPinSetup] = useState(false);
  const [privacyPinInput, setPrivacyPinInput] = useState('');
  const [privacyPinError, setPrivacyPinError] = useState<string | null>(null);
  const [verifyRemovePrivacyPinOpen, setVerifyRemovePrivacyPinOpen] = useState(false);

  const handleSavePin = () => {
    if (pinInput.length < 4) {
      setPinError('PIN must be at least 4 digits.');
      return;
    }
    onUpdateSettings({ pinLockEnabled: true, appPin: pinInput });
    setShowPinModal(false);
    setPinError(null);
  };

  const handleRemovePin = () => {
    onUpdateSettings({ pinLockEnabled: false, appPin: undefined });
    setPinInput('');
  };

  const handleSavePrivacyPin = () => {
    if (!/^\d{4,6}$/.test(privacyPinInput)) {
      setPrivacyPinError('PIN must be 4 to 6 digits.');
      return;
    }
    onUpdateSettings({ privacyPinLockEnabled: true, privacyPin: privacyPinInput });
    setShowPrivacyPinSetup(false);
    setPrivacyPinInput('');
    setPrivacyPinError(null);
  };

  const handleUseExistingAppPin = () => {
    if (!settings.appPin || !/^\d{4,6}$/.test(settings.appPin)) return;
    onUpdateSettings({ privacyPinLockEnabled: true, privacyPin: settings.appPin });
    setShowPrivacyPinSetup(false);
    setPrivacyPinInput('');
    setPrivacyPinError(null);
  };

  const handleConfirmRemovePrivacyPin = () => {
    setVerifyRemovePrivacyPinOpen(false);
    onUpdateSettings({ privacyPinLockEnabled: false, privacyPin: undefined });
  };

  const resolvedSoundMap: Record<AppSoundEffect, SoundPresetId> = {
    ...DEFAULT_SOUND_MAP,
    ...(settings.soundMap ?? {}),
  };

  const hasCustomSoundMap = SOUND_EVENTS.some(
    (ev) => resolvedSoundMap[ev.id] !== DEFAULT_SOUND_MAP[ev.id],
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    onUpdateSettings({ soundEnabled: next });
    if (next) {
      playSound('notification', true);
    }
  };

  const handleToggleVibration = () => {
    const next = !vibrationEnabled;
    onUpdateSettings({ vibrationEnabled: next });
    if (next) {
      triggerHaptic('success', true);
    }
  };

  const handleToggleDeviceNotifications = async () => {
    setDeviceNotifFeedback(null);
    const currentlyActive =
      deviceNotificationsEnabled && deviceNotifPermission === 'granted';

    if (currentlyActive) {
      onUpdateSettings({ deviceNotificationsEnabled: false });
      return;
    }

    const permission = await requestDeviceNotificationPermission();
    setDeviceNotifPermission(permission);

    if (permission === 'granted') {
      onUpdateSettings({ deviceNotificationsEnabled: true });
      const sent = await showDeviceNotification(
        'Phone notifications are active! Alerts will appear in your notification bar.',
        { force: true, tag: 'my-expense-enabled' },
      );
      setDeviceNotifFeedback(
        sent ? 'Test alert sent to your notification bar.' : 'Enabled for this device.',
      );
    } else if (permission === 'denied') {
      onUpdateSettings({ deviceNotificationsEnabled: false });
      setDeviceNotifFeedback(
        'Blocked by browser. Enable Notifications in site/phone settings.',
      );
    } else if (permission === 'unsupported') {
      setDeviceNotifFeedback('This browser does not support system notifications.');
    }
  };

  const handleTestDeviceNotification = async () => {
    const permission = await requestDeviceNotificationPermission();
    setDeviceNotifPermission(permission);
    if (permission !== 'granted') {
      setDeviceNotifFeedback(
        permission === 'denied'
          ? 'Blocked by browser. Allow Notifications in site settings.'
          : 'Please allow notification permission first.',
      );
      return;
    }
    const sent = await showDeviceNotification(
      'Sample notification from My Expense.',
      { force: true, tag: `my-expense-test-${Date.now()}` },
    );
    setDeviceNotifFeedback(
      sent
        ? 'Sent! Pull down your phone notification bar to see it.'
        : 'Could not display notification on this browser.',
    );
  };

  const handleSelectPresetForEvent = (eventId: AppSoundEffect, presetId: SoundPresetId) => {
    const nextMap: Partial<Record<AppSoundEffect, SoundPresetId>> = {
      ...resolvedSoundMap,
      [eventId]: presetId,
    };
    onUpdateSettings({ soundMap: nextMap });
    if (presetId !== 'silent') {
      playSoundPreset(presetId, true);
    }
  };

  const handleResetSounds = () => {
    onUpdateSettings({ soundMap: { ...DEFAULT_SOUND_MAP } });
    playSoundPreset(DEFAULT_SOUND_MAP.notification, true);
  };

  return (
    <div className="animate-view-enter space-y-5 max-w-2xl">
      <div className="hidden lg:block mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Configuration
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Control launch splash, custom sounds, animations, quick amount entry, and app reset.
        </p>
      </div>

      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
        <ConfigToggleRow
          icon={Play}
          title="Launch Animation"
          description="Show the animated My Expense welcome splash whenever you open the app."
          enabled={launchAnimationEnabled}
          onToggle={() =>
            onUpdateSettings({ launchAnimationEnabled: !launchAnimationEnabled })
          }
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={soundEnabled ? Volume2 : VolumeX}
          title="Sound Effects"
          description="Master toggle for confirmation tones across expenses, income, transfers, and alerts."
          enabled={soundEnabled}
          onToggle={handleToggleSound}
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={Vibrate}
          title="Vibration (Haptics)"
          description={
            isVibrationSupported()
              ? 'Feel crisp vibration feedback on tabs, Expense/Income switches, buttons, saves, and deletes.'
              : 'Preference saved for supported phones. This browser or device does not support vibration.'
          }
          enabled={vibrationEnabled}
          onToggle={handleToggleVibration}
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <div>
          <ConfigToggleRow
            icon={Bell}
            title="Phone Notification Bar"
            description={
              deviceNotifPermission === 'unsupported'
                ? 'This browser does not support system notification bar alerts.'
                : deviceNotifPermission === 'denied'
                  ? 'Blocked in browser settings. Allow Notifications for this site to receive phone bar alerts.'
                  : deviceNotifPermission === 'granted' && deviceNotificationsEnabled
                    ? 'Active — app alerts also appear in your phone notification bar.'
                    : 'Show transaction and account alerts in your phone notification bar.'
            }
            enabled={deviceNotificationsEnabled && deviceNotifPermission === 'granted'}
            onToggle={() => {
              void handleToggleDeviceNotifications();
            }}
          />
          {deviceNotifPermission !== 'unsupported' && (
            <div className="px-5 pb-4 pl-[72px] flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  void handleTestDeviceNotification();
                }}
                className="min-h-[34px] px-3 rounded-xl border border-teal-200 dark:border-teal-500/30 bg-teal-50/80 dark:bg-teal-500/12 text-teal-800 dark:text-teal-300 text-xs font-semibold hover:bg-teal-100 dark:hover:bg-teal-500/20 cursor-pointer transition-colors"
              >
                Send Test Notification
              </button>
              {deviceNotifFeedback && (
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {deviceNotifFeedback}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={Sparkles}
          title="Animations"
          description="Smooth transitions, animated amount input, and save or delete confirmation effects."
          enabled={animationsEnabled}
          onToggle={() => onUpdateSettings({ animationsEnabled: !animationsEnabled })}
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={Coins}
          title="Quick Amounts"
          description="Show +50, +100, +200, +500, and +1000 quick-add chips below the amount field."
          enabled={amountSuggestionsEnabled}
          onToggle={() =>
            onUpdateSettings({ amountSuggestionsEnabled: !amountSuggestionsEnabled })
          }
        />
      </section>

      {/* Privacy & Security Section */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={2.1} />
          </div>
          <div>
            <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-tight">
              Privacy &amp; Security Locks
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Secure your app with biometric fingerprint or PIN code
            </p>
          </div>
        </div>

        <ConfigToggleRow
          icon={Fingerprint}
          title="Biometric Fingerprint Lock"
          description="Require device fingerprint, Face ID, or screen lock verification on startup."
          enabled={biometricLockEnabled}
          onToggle={() =>
            onUpdateSettings({ biometricLockEnabled: !biometricLockEnabled })
          }
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <KeyRound className="w-[19px] h-[19px]" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <span className="block text-[15px] font-semibold text-slate-900 dark:text-white leading-tight">
                App PIN Code Lock
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {pinLockEnabled
                  ? 'PIN code lock is active and protecting your app.'
                  : 'Set a numeric PIN code required whenever the app opens.'}
              </span>
            </div>
          </div>

          {pinLockEnabled ? (
            <button
              type="button"
              onClick={handleRemovePin}
              className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold shrink-0 transition-colors cursor-pointer"
            >
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPinInput('');
                setPinError(null);
                setShowPinModal(true);
              }}
              className="h-9 px-3.5 rounded-xl hero-card text-white text-xs font-semibold shrink-0 active:scale-98 transition-transform cursor-pointer"
            >
              Set PIN
            </button>
          )}
        </div>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={privacyModeEnabled ? EyeOff : Eye}
          title="Hide Account & Cash Balances"
          description={
            privacyPinLockEnabled
              ? 'Account & cash balances are protected with a PIN when hidden.'
              : 'Mask only your account and cash balances (Home, Menu, and My Accounts). Monthly expense, today, and averages stay visible.'
          }
          enabled={privacyModeEnabled}
          onToggle={() => {
            if (onTogglePrivacy) {
              onTogglePrivacy();
            } else {
              onUpdateSettings({ privacyModeEnabled: !privacyModeEnabled });
            }
          }}
        />

        <div className="px-5 pb-4 pt-0.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 pl-[54px]">
            Hide Style
          </span>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => onUpdateSettings({ privacyMaskStyle: 'dots' })}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                privacyMaskStyle === 'dots'
                  ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Dots (•••••)
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ privacyMaskStyle: 'blur' })}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                privacyMaskStyle === 'blur'
                  ? 'bg-white dark:bg-[#14181F] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Soft Blur
            </button>
          </div>
        </div>

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <ConfigToggleRow
          icon={EyeOff}
          title="Auto-Hide When Opening App"
          description="Automatically start with account and cash balances hidden every time you reopen My Expense."
          enabled={privacyAutoHideOnOpen}
          onToggle={() =>
            onUpdateSettings({ privacyAutoHideOnOpen: !privacyAutoHideOnOpen })
          }
        />

        <div className="h-px bg-slate-100 dark:bg-slate-800/80 ml-[72px] mr-5" />

        <div className="px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                privacyPinLockEnabled
                  ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400'
                  : 'bg-slate-100 dark:bg-slate-800/90 text-slate-400 dark:text-slate-500'
              }`}
            >
              <LockKeyhole className="w-[19px] h-[19px]" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <span className="block text-[15px] font-semibold text-slate-900 dark:text-white leading-tight">
                Cash Privacy PIN Lock
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                {privacyPinLockEnabled
                  ? 'PIN is required whenever you try to view hidden cash & account balances.'
                  : 'Optional: Require a PIN to reveal balances when Privacy Mode is on.'}
              </span>
            </div>
          </div>

          {privacyPinLockEnabled ? (
            <button
              type="button"
              onClick={() => setVerifyRemovePrivacyPinOpen(true)}
              className="h-9 px-3.5 rounded-xl border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-semibold shrink-0 transition-colors cursor-pointer"
            >
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setPrivacyPinInput('');
                setPrivacyPinError(null);
                setShowPrivacyPinSetup(true);
              }}
              className="h-9 px-3.5 rounded-xl hero-card text-white text-xs font-semibold shrink-0 active:scale-98 transition-transform cursor-pointer"
            >
              Set PIN
            </button>
          )}
        </div>
      </section>

      {/* Custom Event Sound Studio */}
      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 overflow-hidden surface-card shadow-xs">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-[#12161D]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0 ring-1 ring-inset ring-teal-600/10">
              <Music className="w-5 h-5" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-bold text-slate-900 dark:text-white leading-tight">
                Event Sound Studio
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {soundEnabled
                  ? 'Tap any event tab below to customize and test its sound'
                  : 'Sound Effects are currently muted above'}
              </p>
            </div>
          </div>

          {hasCustomSoundMap && (
            <button
              type="button"
              onClick={handleResetSounds}
              className="h-8 px-2.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap border border-teal-200/60 dark:border-teal-500/20"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Horizontal Event Tabs Rail */}
        <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-[#10141A]">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 px-1">
            {SOUND_EVENTS.map((ev) => {
              const visual = EVENT_ICONS[ev.id];
              const EventIcon = visual.icon;
              const isActive = activeSoundTab === ev.id;
              const currentPresetId = resolvedSoundMap[ev.id];
              const currentPreset = SOUND_PRESET_MAP[currentPresetId];

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setActiveSoundTab(ev.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold shrink-0 transition-all cursor-pointer border ${
                    isActive
                      ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-600 dark:border-teal-600 shadow-sm'
                      : 'bg-white dark:bg-[#14181F] text-slate-700 dark:text-slate-300 border-slate-200/75 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : `${visual.iconBg} ${visual.iconColor}`
                    }`}
                  >
                    <EventIcon className="w-3.5 h-3.5" />
                  </span>
                  <div className="text-left">
                    <span className="block leading-tight">{ev.label}</span>
                    <span
                      className={`block text-[10px] font-normal truncate max-w-[90px] ${
                        isActive ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {currentPreset?.label.split('(')[0].trim() || 'Default'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Event Sound Customizer */}
        <div className={`p-4 sm:p-5 space-y-4 ${soundEnabled ? '' : 'opacity-60 pointer-events-none'}`}>
          {/* Active Event Banner & Preview */}
          {(() => {
            const activeMeta = SOUND_EVENTS.find((e) => e.id === activeSoundTab) ?? SOUND_EVENTS[0];
            const visual = EVENT_ICONS[activeMeta.id];
            const EventIcon = visual.icon;
            const currentPresetId = resolvedSoundMap[activeMeta.id];
            const currentPreset = SOUND_PRESET_MAP[currentPresetId];
            const isPlayingThis = previewingPreset === currentPresetId;

            return (
              <div className="rounded-2xl p-4 bg-gradient-to-r from-teal-500/10 via-teal-500/5 to-transparent dark:from-teal-500/15 dark:via-teal-500/10 border border-teal-200/70 dark:border-teal-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-2xl ${visual.iconBg} ${visual.iconColor} flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/5 dark:ring-white/10`}
                  >
                    <EventIcon className="w-5 h-5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {activeMeta.label}
                      </span>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-500/20 text-teal-800 dark:text-teal-300">
                        Active Tone
                      </span>
                    </div>
                    <p className="text-xs font-medium text-teal-800 dark:text-teal-300 mt-0.5 truncate">
                      {currentPreset?.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {activeMeta.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewingPreset(currentPresetId);
                    playSoundPreset(currentPresetId, true);
                    setTimeout(() => setPreviewingPreset(null), 1200);
                  }}
                  disabled={currentPresetId === 'silent'}
                  className="h-9 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs active:scale-98 shrink-0"
                >
                  {isPlayingThis ? (
                    <>
                      <span className="flex items-center gap-0.5">
                        <span className="w-1 h-3.5 bg-white rounded-full animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-1 h-4 bg-white rounded-full animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-1 h-2.5 bg-white rounded-full animate-bounce" />
                      </span>
                      <span>Playing...</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Test Sound</span>
                    </>
                  )}
                </button>
              </div>
            );
          })()}

          {/* Sound Presets Card Grid */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Available Sounds ({SOUND_PRESETS.length})
              </span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500">
                Tap card to select · Press ▶ to preview
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              {SOUND_PRESETS.map((preset) => {
                const isSelected = resolvedSoundMap[activeSoundTab] === preset.id;
                const isSilent = preset.id === 'silent';
                const isPlayingThis = previewingPreset === preset.id;
                const isRealAudio = Boolean(preset.audioFile);

                return (
                  <div
                    key={preset.id}
                    onClick={() => handleSelectPresetForEvent(activeSoundTab, preset.id)}
                    className={`group relative rounded-2xl p-3 border transition-all cursor-pointer flex items-center justify-between gap-3 text-left ${
                      isSelected
                        ? 'bg-teal-50/90 dark:bg-teal-500/15 border-teal-500/70 dark:border-teal-400/60 ring-1 ring-teal-500/30 shadow-xs'
                        : 'bg-white dark:bg-[#12161D] border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-teal-700 dark:bg-teal-500 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400'
                        }`}
                      >
                        {isSilent ? (
                          <VolumeX className="w-4 h-4" />
                        ) : isRealAudio ? (
                          <Coins className="w-4 h-4" />
                        ) : (
                          <Sparkles className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p
                            className={`text-xs font-bold truncate ${
                              isSelected
                                ? 'text-teal-900 dark:text-teal-200'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {preset.label}
                          </p>
                          {isRealAudio && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 shrink-0">
                              HD SFX
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {preset.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isSilent && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewingPreset(preset.id);
                            playSoundPreset(preset.id, true);
                            setTimeout(() => setPreviewingPreset(null), 1200);
                          }}
                          aria-label={`Preview ${preset.label}`}
                          title="Preview tone"
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                            isPlayingThis
                              ? 'bg-teal-700 text-white animate-pulse'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-teal-100 dark:hover:bg-teal-500/20 hover:text-teal-800 dark:hover:text-teal-300'
                          }`}
                        >
                          <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        </button>
                      )}

                      {isSelected ? (
                        <span className="w-6 h-6 rounded-full bg-teal-700 dark:bg-teal-500 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3.5 h-3.5" strokeWidth={3} />
                        </span>
                      ) : (
                        <span className="w-6 h-6 rounded-full border border-slate-200 dark:border-slate-700 group-hover:border-slate-300 dark:group-hover:border-slate-600 shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-rose-200/80 dark:border-rose-500/25 overflow-hidden surface-card">
        <button
          type="button"
          onClick={onResetApp}
          className="w-full min-h-[76px] px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-rose-50/70 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <RotateCcw className="w-[19px] h-[19px]" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <span className="block text-[15px] font-semibold text-rose-600 dark:text-rose-400 leading-tight">
                Reset App
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Clear all accounts, transactions, budgets, and settings, then restart fresh.
              </span>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-rose-400 dark:text-rose-500/80 shrink-0" />
        </button>
      </section>
      {/* PIN Code Modal */}
      {showPinModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Set App PIN"
          >
            <button
              type="button"
              onClick={() => setShowPinModal(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-fade-in cursor-pointer"
              aria-label="Close modal"
            />

            <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#14181F] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl animate-sheet-up space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl hero-card text-white flex items-center justify-center shrink-0">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Set Security PIN
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Enter a 4-digit code
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  New PIN Code
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  className="w-full h-13 px-4 rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200 dark:border-slate-800 text-xl font-bold tracking-widest text-center text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                />
                {pinError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {pinError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPinModal(false)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePin}
                  disabled={pinInput.length < 4}
                  className="flex-1 h-11 rounded-xl hero-card text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save PIN</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Set Cash Privacy PIN Modal */}
      {showPrivacyPinSetup &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Set Cash Privacy PIN"
          >
            <button
              type="button"
              onClick={() => setShowPrivacyPinSetup(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs animate-fade-in cursor-pointer"
              aria-label="Close modal"
            />

            <div className="relative z-10 w-full max-w-sm bg-white dark:bg-[#14181F] rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-2xl animate-sheet-up space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl hero-card text-white flex items-center justify-center shrink-0">
                    <LockKeyhole className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      Cash Privacy PIN
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Set a 4 to 6 digit PIN to unlock balances
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPrivacyPinSetup(false)}
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Privacy PIN Code
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={privacyPinInput}
                  onChange={(e) => {
                    setPrivacyPinInput(e.target.value.replace(/\D/g, ''));
                    if (privacyPinError) setPrivacyPinError(null);
                  }}
                  placeholder="••••"
                  className="w-full h-13 px-4 rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200 dark:border-slate-800 text-xl font-bold tracking-widest text-center text-slate-900 dark:text-white focus:outline-none focus:border-teal-600"
                />
                {privacyPinError && (
                  <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {privacyPinError}
                  </p>
                )}

                {settings.appPin && /^\d{4,6}$/.test(settings.appPin) && (
                  <button
                    type="button"
                    onClick={handleUseExistingAppPin}
                    className="w-full h-10 rounded-xl bg-teal-50 dark:bg-teal-500/15 hover:bg-teal-100/80 dark:hover:bg-teal-500/25 text-teal-800 dark:text-teal-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Use Same as App Lock PIN
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPrivacyPinSetup(false)}
                  className="flex-1 h-11 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePrivacyPin}
                  disabled={privacyPinInput.length < 4}
                  className="flex-1 h-11 rounded-xl hero-card text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98] transition-transform cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save PIN</span>
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Verify current PIN before removing Cash Privacy PIN Lock */}
      <PrivacyPinModal
        open={verifyRemovePrivacyPinOpen}
        correctPin={settings.privacyPin ?? ''}
        title="Remove Privacy PIN"
        subtitle="Enter your current PIN to turn off balance lock."
        onSuccess={handleConfirmRemovePrivacyPin}
        onCancel={() => setVerifyRemovePrivacyPinOpen(false)}
      />
    </div>
  );
}
