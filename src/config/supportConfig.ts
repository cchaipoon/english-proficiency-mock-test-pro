/**
 * Centralized Buy Me a Coffee & Creator Support configuration.
 *
 * To connect your personal Buy Me a Coffee account:
 * Option A (Recommended for publishing): Set VITE_BUYMEACOFFEE_USERNAME=yourhandle
 *          in your hosting provider's environment variables or local .env file.
 * Option B (Direct edit): Set DEFAULT_BUYMEACOFFEE_USERNAME below to your handle.
 */
export const DEFAULT_BUYMEACOFFEE_USERNAME = 'cchaipoon';

const BUYMEACOFFEE_BASE_URL = 'https://buymeacoffee.com/';
const VALID_USERNAME_REGEX = /^[a-zA-Z0-9._-]{1,64}$/;

/**
 * Normalizes and validates a Buy Me a Coffee username or full URL.
 * Strictly allows only https://buymeacoffee.com/ URLs to prevent open redirects
 * or unsafe protocol injection (e.g., javascript:, data:, or third-party hosts).
 */
export function resolveBuyMeACoffeeUrl(rawUsername?: string, rawUrl?: string): string {
  const candidateUrl = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (candidateUrl) {
    try {
      const parsed = new URL(candidateUrl);
      const hostname = parsed.hostname.toLowerCase();
      if (
        parsed.protocol === 'https:' &&
        (hostname === 'buymeacoffee.com' || hostname === 'www.buymeacoffee.com')
      ) {
        const cleanPath = parsed.pathname.replace(/^\/+|\/+$/g, '');
        if (!cleanPath) {
          return BUYMEACOFFEE_BASE_URL;
        }
        if (VALID_USERNAME_REGEX.test(cleanPath)) {
          return `${BUYMEACOFFEE_BASE_URL}${encodeURIComponent(cleanPath)}`;
        }
      }
    } catch {
      // Fall through to username / safe default
    }
  }

  const candidateUsername = typeof rawUsername === 'string' ? rawUsername.trim().replace(/^@/, '') : '';
  if (candidateUsername && VALID_USERNAME_REGEX.test(candidateUsername)) {
    return `${BUYMEACOFFEE_BASE_URL}${encodeURIComponent(candidateUsername)}`;
  }

  return BUYMEACOFFEE_BASE_URL;
}

function getEnvString(key: 'VITE_BUYMEACOFFEE_USERNAME' | 'VITE_BUYMEACOFFEE_URL'): string {
  try {
    const meta = import.meta as unknown as { env?: Record<string, string | undefined> };
    return meta?.env?.[key] ?? '';
  } catch {
    return '';
  }
}

export const BUYMEACOFFEE_USERNAME = (
  getEnvString('VITE_BUYMEACOFFEE_USERNAME') || DEFAULT_BUYMEACOFFEE_USERNAME
).trim();

export function getBuyMeACoffeeUrl(): string {
  return resolveBuyMeACoffeeUrl(
    BUYMEACOFFEE_USERNAME,
    getEnvString('VITE_BUYMEACOFFEE_URL')
  );
}

export function isBuyMeACoffeeConfigured(): boolean {
  return getBuyMeACoffeeUrl() !== BUYMEACOFFEE_BASE_URL;
}
