/* ============================================================
   تثبيت التطبيق على الشاشة الرئيسية
   ============================================================ */

import { isIOS, isStandalone, toast } from './util.js';

const DISMISS_KEY = 'mazag.installDismissed';

let deferredPrompt = null;
let installedThisSession = false;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    document.dispatchEvent(new CustomEvent('mazag:installable'));
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedThisSession = true;
    toast('تم تثبيت مزاج على جهازك');
    document.dispatchEvent(new CustomEvent('mazag:installable'));
  });
}

export function isInstalled() {
  return isStandalone();
}

export function canPrompt() {
  return !!deferredPrompt && !isInstalled();
}

/** هل نعرض تنبيه التثبيت؟ */
export function shouldOfferInstall() {
  if (isInstalled() || installedThisSession) return false;
  if (isBannerDismissed()) return false;
  return canPrompt() || isIOS();
}

export function isBannerDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch (err) {
    return false;
  }
}

export function dismissBanner() {
  try {
    localStorage.setItem(DISMISS_KEY, '1');
  } catch (err) {
    /* ignore */
  }
}

/**
 * يفتح نافذة التثبيت. يرجع 'accepted' أو 'dismissed' أو 'unavailable'.
 */
export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const prompt = deferredPrompt;
  deferredPrompt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice && choice.outcome === 'accepted') {
      installedThisSession = true;
      return 'accepted';
    }
    return 'dismissed';
  } catch (err) {
    console.error(err);
    return 'unavailable';
  }
}

export function isIOSSafariHint() {
  return isIOS() && !isInstalled();
}
