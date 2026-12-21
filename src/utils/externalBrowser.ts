/**
 * Detects whether the current page is running inside a social/chat in-app WebView
 * (LINE, Facebook, Messenger, Instagram, TikTok, WeChat, X/Twitter, Zalo, etc.)
 * and provides helpers to break out into the device's external browser (Chrome / Safari).
 */

const IN_APP_PATTERNS: readonly RegExp[] = [
  /\bLine\//i,
  /\bFBAN\b|\bFBAV\b|\bFB_IAB\b|\bFBIOS\b|\bFB4A\b|\bMessenger\b|\bOrca-Android\b/i,
  /\bInstagram\b/i,
  /\bTikTok\b|\bBytedanceWebview\b|\bmusical_ly\b|\bByteLocale\b/i,
  /\bMicroMessenger\b/i,
  /\bTwitter\b/i,
  /\bZalo\b/i,
  /\bLinkedInApp\b/i,
  /\bSnapchat\b/i,
  /\bBarcelona\b/i, // Threads
  /; wv\)/i, // Generic Android WebView
];

export function isInAppBrowser(ua?: string): boolean {
  if (typeof navigator === 'undefined') return false;
  const agent = ua ?? navigator.userAgent ?? '';
  if (!agent) return false;
  return IN_APP_PATTERNS.some((re) => re.test(agent));
}

export function isLineInAppBrowser(ua?: string): boolean {
  if (typeof navigator === 'undefined') return false;
  const agent = ua ?? navigator.userAgent ?? '';
  return /\bLine\//i.test(agent);
}

export function isAndroid(ua?: string): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(ua ?? navigator.userAgent ?? '');
}

export function isIOS(ua?: string): boolean {
  if (typeof navigator === 'undefined') return false;
  const agent = ua ?? navigator.userAgent ?? '';
  return (
    /iPhone|iPad|iPod/i.test(agent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

/**
 * Builds a shareable or breakout URL with `openExternalBrowser=1`
 * (LINE's official parameter to launch directly in the default external browser)
 * plus optional extra query parameters (e.g. `open=1` or `save=wish`).
 */
export function buildExternalBrowserUrl(
  rawUrl: string,
  extraParams?: Record<string, string>,
): string {
  try {
    const parsed = new URL(
      rawUrl,
      typeof window !== 'undefined' ? window.location.origin : undefined,
    );
    parsed.searchParams.set('openExternalBrowser', '1');
    if (extraParams) {
      for (const [key, value] of Object.entries(extraParams)) {
        parsed.searchParams.set(key, value);
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Returns the best href to break out of an in-app browser into the external browser.
 * - LINE: `https://...?openExternalBrowser=1`
 * - Android (Messenger, Facebook, Instagram, TikTok, etc.):
 *   `intent://<host><path>#Intent;scheme=https;package=com.android.chrome;...;end`
 *   (Explicitly targeting `com.android.chrome` prevents Meta's WebView from swallowing the intent,
 *   while `S.browser_fallback_url` gracefully handles devices without Chrome.)
 * - iOS: `x-safari-https://...` (iOS 15+)
 */
export function getExternalBrowserHref(targetUrl?: string): string {
  if (typeof window === 'undefined') return targetUrl || '';
  const externalUrl = buildExternalBrowserUrl(targetUrl || window.location.href);

  if (isLineInAppBrowser()) {
    return externalUrl;
  }

  if (isAndroid()) {
    try {
      const parsed = new URL(externalUrl);
      const scheme = parsed.protocol.replace(':', '') || 'https';
      const stripped = externalUrl.replace(/^https?:\/\//i, '');
      return (
        `intent://${stripped}#Intent;` +
        `scheme=${scheme};` +
        `package=com.android.chrome;` +
        `action=android.intent.action.VIEW;` +
        `category=android.intent.category.BROWSABLE;` +
        `S.browser_fallback_url=${encodeURIComponent(externalUrl)};end`
      );
    } catch {
      return externalUrl;
    }
  }

  if (isIOS()) {
    const safariUrl = externalUrl.replace(/^https:\/\//i, 'x-safari-https://');
    if (safariUrl !== externalUrl) {
      return safariUrl;
    }
  }

  return externalUrl;
}

/**
 * Attempts to launch the given URL in the device's external browser (Chrome / Safari)
 * using a real anchor click inside the current user gesture (more reliable in Messenger/Facebook
 * WebViews than bare `window.location.href` assignments).
 */
export function openInDefaultBrowser(targetUrl?: string): boolean {
  if (typeof window === 'undefined') return false;
  const href = getExternalBrowserHref(targetUrl);

  try {
    const a = document.createElement('a');
    a.href = href;
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    window.location.href = href;
    return true;
  }
}
