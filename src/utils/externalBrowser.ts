/**
 * Detects whether the current page is running inside a social/chat in-app WebView
 * (LINE, Facebook, Messenger, Instagram, TikTok, WeChat, X/Twitter, Zalo, etc.)
 * and provides helpers to break out into the device's default external browser.
 */

const IN_APP_PATTERNS: readonly RegExp[] = [
  /\bLine\//i,
  /\bFBAN\b|\bFBAV\b|\bFB_IAB\b|\bFBIOS\b|\bMessenger\b/i,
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
    const parsed = new URL(rawUrl, typeof window !== 'undefined' ? window.location.origin : undefined);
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
 * Attempts to launch the given URL in the device's default external browser,
 * breaking out of LINE, Facebook, Messenger, Instagram, TikTok, and other in-app WebViews.
 * Returns true if a breakout navigation was triggered.
 */
export function openInDefaultBrowser(targetUrl?: string): boolean {
  if (typeof window === 'undefined') return false;
  const externalUrl = buildExternalBrowserUrl(targetUrl || window.location.href);

  // 1. LINE in-app browser natively honors `openExternalBrowser=1` on navigation
  if (isLineInAppBrowser()) {
    window.location.href = externalUrl;
    return true;
  }

  // 2. Android in-app browsers (Facebook, Messenger, Instagram, TikTok, etc.)
  //    Use Android VIEW intent without hardcoding a browser package so the OS opens the user's default browser.
  if (isAndroid()) {
    try {
      const parsed = new URL(externalUrl);
      const scheme = parsed.protocol.replace(':', '') || 'https';
      const stripped = externalUrl.replace(/^https?:\/\//i, '');
      const intentUrl =
        `intent://${stripped}#Intent;` +
        `scheme=${scheme};` +
        `action=android.intent.action.VIEW;` +
        `category=android.intent.category.BROWSABLE;` +
        `S.browser_fallback_url=${encodeURIComponent(externalUrl)};end`;
      window.location.href = intentUrl;
      return true;
    } catch {
      window.location.href = externalUrl;
      return true;
    }
  }

  // 3. iOS in-app browsers (Safari breakout via x-safari-https:// supported on iOS 15+)
  if (isIOS()) {
    try {
      const safariUrl = externalUrl.replace(/^https:\/\//i, 'x-safari-https://');
      if (safariUrl !== externalUrl) {
        window.location.href = safariUrl;
        return true;
      }
    } catch {
      // Fallback below
    }
  }

  // 4. Generic fallback
  window.open(externalUrl, '_blank', 'noopener,noreferrer');
  return true;
}
