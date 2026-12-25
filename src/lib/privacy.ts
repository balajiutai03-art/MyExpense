export type PrivacyMaskStyle = 'dots' | 'blur';

interface PrivacyRuntimeState {
  hidden: boolean;
  style: PrivacyMaskStyle;
}

const runtimeState: PrivacyRuntimeState = {
  hidden: false,
  style: 'dots',
};

export function setGlobalPrivacyState(hidden: boolean, style: PrivacyMaskStyle = 'dots'): void {
  runtimeState.hidden = hidden;
  runtimeState.style = style;
}

export function isGlobalPrivacyHidden(): boolean {
  return runtimeState.hidden;
}

export function getGlobalPrivacyMaskStyle(): PrivacyMaskStyle {
  return runtimeState.style;
}
