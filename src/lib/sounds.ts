import type { AppSoundEffect, SoundPresetId } from '../types/expense';
import { triggerHaptic, type HapticPattern } from './haptics';

export type { AppSoundEffect, SoundPresetId };

export interface SoundPresetMeta {
  id: SoundPresetId;
  label: string;
  description: string;
  audioFile?: string;
}

export const SOUND_PRESETS: SoundPresetMeta[] = [
  {
    id: 'cash_register',
    label: 'Cash Register (Cha-Ching)',
    description: 'Classic cash drawer & bell payout sound',
    audioFile: '/sounds/cash-register.mp3',
  },
  {
    id: 'coin_win',
    label: 'Gold Coin Payout',
    description: 'Bright rewarding coin & chime burst',
    audioFile: '/sounds/coin-win.mp3',
  },
  {
    id: 'clinking_coins',
    label: 'Clinking Coins',
    description: 'Crisp metallic coins clinking together',
    audioFile: '/sounds/clinking-coins.mp3',
  },
  {
    id: 'pay_confirm',
    label: 'Payment Confirm Ding',
    description: 'Clean instant digital payment confirmation',
    audioFile: '/sounds/pay-confirm.mp3',
  },
  {
    id: 'success_chime',
    label: 'Fintech Success Chime',
    description: 'Modern wallet completion chime',
    audioFile: '/sounds/success-chime.mp3',
  },
  {
    id: 'positive_bell',
    label: 'Positive Alert Bell',
    description: 'Warm, gentle notification bell ring',
    audioFile: '/sounds/positive-bell.mp3',
  },
  {
    id: 'transfer_whoosh',
    label: 'Transfer Whoosh',
    description: 'Fluid air-glide transfer sound effect',
    audioFile: '/sounds/transfer-whoosh.mp3',
  },
  {
    id: 'soft_remove',
    label: 'Soft Remove Tone',
    description: 'Subtle interface delete confirmation',
    audioFile: '/sounds/soft-remove.mp3',
  },
  {
    id: 'chime_classic',
    label: 'Classic Chime',
    description: 'Crisp two-note synth bell',
  },
  {
    id: 'gpay_spark',
    label: 'Fintech Ping',
    description: 'Bright ascending synth confirmation',
  },
  {
    id: 'coin_drop',
    label: 'Coin Drop',
    description: 'Sparkly double coin synth ping',
  },
  {
    id: 'coin_cascade',
    label: 'Cash Cascade',
    description: 'Upbeat four-note celebratory synth',
  },
  {
    id: 'glide_whoosh',
    label: 'Smooth Glide',
    description: 'Rising synth transfer tone + bell',
  },
  {
    id: 'crystal_bell',
    label: 'Crystal Bell',
    description: 'Delicate high notification ring',
  },
  {
    id: 'double_tap',
    label: 'Clean Pop',
    description: 'Snappy modern double confirmation',
  },
  {
    id: 'zen_marimba',
    label: 'Warm Marimba',
    description: 'Soft acoustic wooden chime',
  },
  {
    id: 'soft_down',
    label: 'Soft Drop',
    description: 'Gentle descending remove tone',
  },
  {
    id: 'low_alert',
    label: 'Subtle Alert',
    description: 'Muted two-pulse warning tone',
  },
  {
    id: 'silent',
    label: 'Mute (Silent)',
    description: 'Do not play sound for this action',
  },
];

export const SOUND_PRESET_MAP: Record<SoundPresetId, SoundPresetMeta> = SOUND_PRESETS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SoundPresetId, SoundPresetMeta>,
);

export const VALID_SOUND_PRESETS = new Set<SoundPresetId>(SOUND_PRESETS.map((p) => p.id));

export const DEFAULT_SOUND_MAP: Record<AppSoundEffect, SoundPresetId> = {
  expense: 'cash_register',
  income: 'coin_win',
  transfer: 'transfer_whoosh',
  notification: 'positive_bell',
  success: 'pay_confirm',
  delete: 'soft_remove',
  error: 'low_alert',
};

export interface SoundEventMeta {
  id: AppSoundEffect;
  label: string;
  description: string;
}

export const SOUND_EVENTS: SoundEventMeta[] = [
  {
    id: 'expense',
    label: 'Expense Saved',
    description: 'Plays when you record a new expense',
  },
  {
    id: 'income',
    label: 'Income Added',
    description: 'Plays when income is credited to an account',
  },
  {
    id: 'transfer',
    label: 'Account Transfer',
    description: 'Plays when transferring money between accounts',
  },
  {
    id: 'notification',
    label: 'Notifications & Alerts',
    description: 'Plays for updates, new alerts, and account switches',
  },
  {
    id: 'success',
    label: 'Updates & Saves',
    description: 'Plays when editing items, budgets, or categories',
  },
  {
    id: 'delete',
    label: 'Delete Action',
    description: 'Plays when deleting a transaction, account, or category',
  },
  {
    id: 'error',
    label: 'Error / Warning',
    description: 'Plays when an action fails or needs attention',
  },
];

let audioCtx: AudioContext | null = null;
let soundsEnabled = true;
let activeSoundMap: Record<AppSoundEffect, SoundPresetId> = { ...DEFAULT_SOUND_MAP };
const audioCache = new Map<string, HTMLAudioElement>();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getOrCreateAudioElement(src: string): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  let audio = audioCache.get(src);
  if (!audio) {
    audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = 0.72;
    audioCache.set(src, audio);
  }
  return audio;
}

export function setSoundEffectsEnabled(enabled: boolean): void {
  soundsEnabled = enabled;
}

export function setSoundEffectsMap(
  customMap?: Partial<Record<AppSoundEffect, SoundPresetId>>,
): void {
  activeSoundMap = {
    ...DEFAULT_SOUND_MAP,
    ...(customMap ?? {}),
  };
}

export function primeAudioContext(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  if (typeof window !== 'undefined') {
    for (const preset of SOUND_PRESETS) {
      if (preset.audioFile) {
        getOrCreateAudioElement(preset.audioFile);
      }
    }
  }
}

interface ToneStep {
  freq: number;
  endFreq?: number;
  delay: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
}

function scheduleTones(ctx: AudioContext, steps: ToneStep[]): void {
  const now = ctx.currentTime;

  for (const step of steps) {
    const start = now + step.delay;
    const stop = start + step.duration;

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = step.type ?? 'sine';
    osc.frequency.setValueAtTime(step.freq, start);
    if (step.endFreq && step.endFreq !== step.freq) {
      osc.frequency.exponentialRampToValueAtTime(step.endFreq, stop);
    }

    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.linearRampToValueAtTime(step.gain, start + 0.014);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(start);
    osc.stop(stop + 0.02);
  }
}

function playSynthPreset(preset: SoundPresetId): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    switch (preset) {
      case 'cash_register':
      case 'coin_drop':
        scheduleTones(ctx, [
          { freq: 987.77, delay: 0, duration: 0.08, gain: 0.09, type: 'sine' },
          { freq: 1318.51, delay: 0.065, duration: 0.28, gain: 0.1, type: 'triangle' },
          { freq: 2637.02, delay: 0.07, duration: 0.18, gain: 0.025, type: 'sine' },
        ]);
        break;

      case 'coin_win':
      case 'clinking_coins':
      case 'coin_cascade':
        scheduleTones(ctx, [
          { freq: 587.33, delay: 0, duration: 0.09, gain: 0.08, type: 'sine' },
          { freq: 739.99, delay: 0.06, duration: 0.1, gain: 0.09, type: 'sine' },
          { freq: 880, delay: 0.12, duration: 0.11, gain: 0.1, type: 'sine' },
          { freq: 1174.66, delay: 0.18, duration: 0.28, gain: 0.11, type: 'triangle' },
        ]);
        break;

      case 'pay_confirm':
      case 'chime_classic':
        scheduleTones(ctx, [
          { freq: 523.25, delay: 0, duration: 0.13, gain: 0.11, type: 'sine' },
          { freq: 783.99, delay: 0.085, duration: 0.24, gain: 0.12, type: 'sine' },
          { freq: 1567.98, delay: 0.09, duration: 0.18, gain: 0.03, type: 'triangle' },
        ]);
        break;

      case 'success_chime':
      case 'gpay_spark':
        scheduleTones(ctx, [
          { freq: 523.25, delay: 0, duration: 0.11, gain: 0.09, type: 'sine' },
          { freq: 659.25, delay: 0.07, duration: 0.12, gain: 0.1, type: 'sine' },
          { freq: 783.99, delay: 0.14, duration: 0.13, gain: 0.11, type: 'sine' },
          { freq: 1046.5, delay: 0.21, duration: 0.28, gain: 0.11, type: 'triangle' },
        ]);
        break;

      case 'transfer_whoosh':
      case 'glide_whoosh':
        scheduleTones(ctx, [
          { freq: 440, endFreq: 659.25, delay: 0, duration: 0.14, gain: 0.09, type: 'sine' },
          { freq: 880, delay: 0.11, duration: 0.22, gain: 0.1, type: 'sine' },
        ]);
        break;

      case 'positive_bell':
      case 'crystal_bell':
        scheduleTones(ctx, [
          { freq: 987.77, delay: 0, duration: 0.12, gain: 0.075, type: 'sine' },
          { freq: 1318.51, delay: 0.065, duration: 0.22, gain: 0.07, type: 'sine' },
        ]);
        break;

      case 'double_tap':
        scheduleTones(ctx, [
          { freq: 587.33, delay: 0, duration: 0.11, gain: 0.08, type: 'sine' },
          { freq: 880, delay: 0.075, duration: 0.2, gain: 0.09, type: 'sine' },
        ]);
        break;

      case 'zen_marimba':
        scheduleTones(ctx, [
          { freq: 440, delay: 0, duration: 0.14, gain: 0.11, type: 'triangle' },
          { freq: 659.25, delay: 0.09, duration: 0.24, gain: 0.1, type: 'triangle' },
        ]);
        break;

      case 'soft_remove':
      case 'soft_down':
        scheduleTones(ctx, [
          { freq: 392, delay: 0, duration: 0.1, gain: 0.08, type: 'sine' },
          { freq: 261.63, delay: 0.08, duration: 0.18, gain: 0.07, type: 'sine' },
        ]);
        break;

      case 'low_alert':
        scheduleTones(ctx, [
          { freq: 220, delay: 0, duration: 0.11, gain: 0.08, type: 'triangle' },
          { freq: 185, delay: 0.11, duration: 0.15, gain: 0.07, type: 'triangle' },
        ]);
        break;
    }
  } catch {
    // ignore Web Audio playback errors on restricted environments
  }
}

export function playSoundPreset(preset: SoundPresetId, force = false): void {
  if (preset === 'silent') return;
  if (!soundsEnabled && !force) return;

  const meta = SOUND_PRESET_MAP[preset];
  if (meta?.audioFile) {
    const audio = getOrCreateAudioElement(meta.audioFile);
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            playSynthPreset(preset);
          });
        }
        return;
      } catch {
        playSynthPreset(preset);
        return;
      }
    }
  }

  playSynthPreset(preset);
}

const SOUND_TO_HAPTIC: Record<AppSoundEffect, HapticPattern> = {
  expense: 'expense',
  income: 'income',
  transfer: 'transfer',
  notification: 'tap',
  success: 'success',
  delete: 'delete',
  error: 'error',
};

export function playSound(effect: AppSoundEffect, force = false): void {
  triggerHaptic(SOUND_TO_HAPTIC[effect]);
  const preset = activeSoundMap[effect] ?? DEFAULT_SOUND_MAP[effect];
  playSoundPreset(preset, force);
}
