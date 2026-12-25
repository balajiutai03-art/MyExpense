export type HapticPattern =
  | 'tap'
  | 'soft'
  | 'switch'
  | 'heavy'
  | 'success'
  | 'delete'
  | 'error'
  | 'income'
  | 'expense'
  | 'transfer';

const HAPTIC_PATTERNS: Record<HapticPattern, number | number[]> = {
  tap: 10,
  soft: 7,
  switch: 16,
  heavy: 26,
  success: [18, 36, 26],
  delete: [28, 28, 16],
  error: [36, 30, 36, 30, 50],
  income: [16, 30, 28],
  expense: [20, 24, 14],
  transfer: [14, 24, 18],
};

const THROTTLED_PATTERNS = new Set<HapticPattern>(['tap', 'soft', 'switch']);
const MIN_GAP_MS = 18;

let hapticsEnabled = true;
let lastVibrationAt = 0;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

export function isVibrationSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.vibrate === 'function'
  );
}

export function triggerHaptic(pattern: HapticPattern = 'tap', force = false): void {
  if (!hapticsEnabled && !force) return;
  if (!isVibrationSupported()) return;

  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (!force && THROTTLED_PATTERNS.has(pattern) && now - lastVibrationAt < MIN_GAP_MS) {
    return;
  }
  lastVibrationAt = now;

  try {
    navigator.vibrate(HAPTIC_PATTERNS[pattern]);
  } catch {
    // Ignore vibration errors in restricted browsers or iframes
  }
}
