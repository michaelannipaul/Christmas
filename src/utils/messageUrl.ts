import { DEFAULT_MESSAGE, MOOD_PRESETS, type GreetingMessage, type MoodPresetId } from '../config/defaultMessage';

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
      const raw = hash.slice(3);
      const decoded = JSON.parse(fromBase64Url(raw));
      return {
        to: typeof decoded.to === 'string' && decoded.to.trim() ? decoded.to : DEFAULT_MESSAGE.to,
        msg: typeof decoded.msg === 'string' && decoded.msg.trim() ? decoded.msg : DEFAULT_MESSAGE.msg,
        from: typeof decoded.from === 'string' && decoded.from.trim() ? decoded.from : DEFAULT_MESSAGE.from,
        preset: isValidPreset(decoded.preset) ? decoded.preset : DEFAULT_MESSAGE.preset,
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
  const payload = JSON.stringify({
    to: message.to,
    msg: message.msg,
    from: message.from,
    preset: message.preset,
  });
  const encoded = toBase64Url(payload);
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = `m=${encoded}`;
  return url.toString();
}
