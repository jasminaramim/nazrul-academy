import { GlobalConfig, Student } from '../../shared/types';

/**
 * Helpers for safely preloading ID card images as inline Data URLs,
 * waiting for image decoding, generating collision-free filenames,
 * and converting rendered cards into downloadable JPEG / ZIP binaries.
 */

export const TRANSPARENT_PIXEL =
  'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export function createInitialsAvatarDataUrl(name: string): string {
  const cleanName = (name || 'NA').trim();
  const parts = cleanName.split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`
      : cleanName.slice(0, 2);

  const safeInitials = initials.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#065f46"/>
        <stop offset="100%" stop-color="#022c22"/>
      </linearGradient>
    </defs>
    <rect width="240" height="240" fill="url(#g)"/>
    <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#fde68a" font-family="sans-serif" font-size="84" font-weight="700">${safeInitials}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function imageUrlToDataUrl(
  url?: string,
  fallbackDataUrl: string = ''
): Promise<string> {
  if (!url || typeof url !== 'string' || !url.trim()) return fallbackDataUrl;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/')) return trimmed;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(trimmed, {
      mode: 'cors',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!res.ok) return fallbackDataUrl;

    const blob = await res.blob();
    if (!blob || blob.size === 0) return fallbackDataUrl;
    if (blob.type && !blob.type.startsWith('image/')) return fallbackDataUrl;

    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result;
        if (typeof result === 'string' && result.startsWith('data:image/')) {
          resolve(result);
        } else {
          resolve(fallbackDataUrl);
        }
      };
      reader.onerror = () => resolve(fallbackDataUrl);
      reader.readAsDataURL(blob);
    });
  } catch {
    return fallbackDataUrl;
  } finally {
    clearTimeout(timer);
  }
}

export async function buildPreloadedCardConfig(
  globalConfig: GlobalConfig
): Promise<GlobalConfig> {
  const rawBg =
    globalConfig?.cardBackgroundUrl ||
    'https://images.unsplash.com/photo-1557683316-973673baf926?q=80&w=600&auto=format&fit=crop';
  const rawLogo = globalConfig?.cardLogoUrl || (globalConfig as any)?.logoUrl || '';

  const [bgDataUrl, logoDataUrl] = await Promise.all([
    imageUrlToDataUrl(rawBg, TRANSPARENT_PIXEL),
    imageUrlToDataUrl(rawLogo, TRANSPARENT_PIXEL),
  ]);

  return {
    ...globalConfig,
    cardBackgroundUrl: bgDataUrl,
    cardLogoUrl: logoDataUrl,
    logoUrl: logoDataUrl,
  } as GlobalConfig;
}

export function sanitizeFilename(input: string, fallback: string = 'student'): string {
  const cleaned = (input || '')
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001F]+/g, '')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return cleaned || fallback;
}

/**
 * Generates a unique, safe filename in the format: <StudentName>_<StudentID>.jpg
 */
export function buildUniqueCardFilename(
  student: Student,
  index: number,
  usedNames?: Set<string>
): string {
  const safeName = sanitizeFilename(student.name || '', `student_${index + 1}`);
  const rawId = student.id || (student as any)._id || String(index + 1);
  const safeId = sanitizeFilename(String(rawId), String(index + 1));

  let base = `${safeName}_${safeId}`;
  if (!usedNames) {
    return `${base}.jpg`;
  }

  let candidate = `${base}.jpg`;
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${base}_${counter}.jpg`;
    counter++;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function isApprovedStudent(student: Student): boolean {
  if (!student) return false;
  return student.status !== 'pending' && (student as any).status !== 'rejected';
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  if (!base64) throw new Error('Invalid image data URL');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function waitForCardReady(
  getContainer: () => HTMLElement | null
): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });

  const container = getContainer();
  if (container) {
    const imgs = Array.from(container.querySelectorAll('img'));
    await Promise.all(
      imgs.map(async (img) => {
        try {
          if (typeof img.decode === 'function') {
            await img.decode();
          }
        } catch {
          // Ignore decode errors on fallback pixels
        }
      })
    );
  }

  await new Promise<void>((resolve) => setTimeout(resolve, 25));
}
