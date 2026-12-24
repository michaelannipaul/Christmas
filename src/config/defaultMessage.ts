export type MoodPresetId = 'cozy-winter' | 'midnight-blue' | 'golden-embers';

export interface GreetingMessage {
  to: string;
  msg: string;
  from: string;
  preset: MoodPresetId;
}

export interface MoodPreset {
  id: MoodPresetId;
  label: string;
  accentHex: string;
  borderClass: string;
  glowClass: string;
  badgeClass: string;
  signatureClass: string;
}

export const MOOD_PRESETS: Record<MoodPresetId, MoodPreset> = {
  'cozy-winter': {
    id: 'cozy-winter',
    label: 'Cozy Winter',
    accentHex: '#f59e0b',
    borderClass: 'border-amber-400/25',
    glowClass: 'shadow-[0_0_40px_rgba(245,158,11,0.12)]',
    badgeClass: 'text-amber-300/90',
    signatureClass: 'text-amber-200/80',
  },
  'midnight-blue': {
    id: 'midnight-blue',
    label: 'Midnight Blue',
    accentHex: '#60a5fa',
    borderClass: 'border-sky-400/25',
    glowClass: 'shadow-[0_0_40px_rgba(56,189,248,0.14)]',
    badgeClass: 'text-sky-300/90',
    signatureClass: 'text-sky-200/80',
  },
  'golden-embers': {
    id: 'golden-embers',
    label: 'Golden Embers',
    accentHex: '#fb7185',
    borderClass: 'border-rose-400/25',
    glowClass: 'shadow-[0_0_40px_rgba(251,113,133,0.14)]',
    badgeClass: 'text-rose-300/90',
    signatureClass: 'text-rose-200/80',
  },
};

export const DEFAULT_MESSAGE: GreetingMessage = {
  to: 'For You',
  msg: 'May your winter nights be warm,\nyour cocoa stay steaming,\nand every little light find you well.',
  from: '— Sent with warmth',
  preset: 'cozy-winter',
};
