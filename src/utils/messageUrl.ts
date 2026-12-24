import { DEFAULT_MESSAGE, MOOD_PRESETS, type GreetingMessage, type MoodPresetId } from '../config/defaultMessage';

const PRESET_LIST: MoodPresetId[] = ['cozy-winter', 'midnight-blue', 'golden-embers'];
const SEP = '\x1f';

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64: string): string {
  const norm = b64.replace(/-/g, '+').replace(/_/g, '/');
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function isValidPreset(p: unknown): p is MoodPresetId {
  return typeof p === 'string' && p in MOOD_PRESETS;
}

export function readMessageFromUrl(): GreetingMessage {
  try {
    // 1. Check Base64 hash (#m=...)
    const hash = window.location.hash;
    if (hash && hash.startsWith('#m=')) {
      const text = fromBase64Url(hash.slice(3));

      // Support legacy JSON format if previously shared
      if (text.startsWith('{')) {
        const decoded = JSON.parse(text);
        return {
          to: typeof decoded.to === 'string' && decoded.to.trim() ? decoded.to : DEFAULT_MESSAGE.to,
          msg: typeof decoded.msg === 'string' && decoded.msg.trim() ? decoded.msg : DEFAULT_MESSAGE.msg,
          from: typeof decoded.from === 'string' && decoded.from.trim() ? decoded.from : DEFAULT_MESSAGE.from,
          preset: isValidPreset(decoded.preset) ? decoded.preset : DEFAULT_MESSAGE.preset,
        };
      }

      // Compact delimited format: <presetIdx>\x1f<to>\x1f<msg>\x1f<from>
      const [pStr = '0', to = '', msg = '', from = ''] = text.split(SEP);
      const preset = PRESET_LIST[Number(pStr)] ?? DEFAULT_MESSAGE.preset;
      return {
        to: to.trim() ? to : DEFAULT_MESSAGE.to,
        msg: msg.trim() ? msg : DEFAULT_MESSAGE.msg,
        from: from.trim() ? from : DEFAULT_MESSAGE.from,
        preset,
      };
    }

    // 2. Check query params (?to=...&msg=...&from=...&preset=...)
    const params = new URLSearchParams(window.location.search);
    const to = params.get('to');
    const msg = params.get('msg');
    const from = params.get('from');
    const preset = params.get('preset');

    if (to || msg || from || preset) {
      return {
        to: to || DEFAULT_MESSAGE.to,
        msg: msg || DEFAULT_MESSAGE.msg,
        from: from || DEFAULT_MESSAGE.from,
        preset: isValidPreset(preset) ? preset : DEFAULT_MESSAGE.preset,
      };
    }
  } catch {
    // Fallback cleanly to default message
  }
  return { ...DEFAULT_MESSAGE };
}

export function buildShareableUrl(message: GreetingMessage): string {
  const url = new URL(window.location.href);
  url.search = '';

  const pIdx = Math.max(0, PRESET_LIST.indexOf(message.preset));
  const to = message.to === DEFAULT_MESSAGE.to ? '' : message.to;
  const msg = message.msg === DEFAULT_MESSAGE.msg ? '' : message.msg;
  const from = message.from === DEFAULT_MESSAGE.from ? '' : message.from;

  // If everything matches the default, return the clean base URL
  if (pIdx === 0 && !to && !msg && !from) {
    url.hash = '';
    return url.toString();
  }

  // Trim trailing empty segments for shortest possible URL
  const parts = [String(pIdx), to, msg, from];
  while (parts.length > 1 && parts[parts.length - 1] === '') {
    parts.pop();
  }

  url.hash = `m=${toBase64Url(parts.join(SEP))}`;
  return url.toString();
}
