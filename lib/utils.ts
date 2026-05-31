const DEBUG_KEY = "autopilot_debug";

export function debug(...args: unknown[]): void {
  try {
    const isDebug = localStorage.getItem(DEBUG_KEY) === "true";
    if (isDebug) {
      console.log("[AutoPilot]", ...args);
    }
  } catch {}
}

export function setDebugMode(enabled: boolean): void {
  try {
    localStorage.setItem(DEBUG_KEY, enabled ? "true" : "false");
  } catch {}
}

export function isDebugMode(): boolean {
  try {
    return localStorage.getItem(DEBUG_KEY) === "true";
  } catch {
    return false;
  }
}

export function detectCaptcha(): boolean {
  const indicators = [
    'iframe[src*="recaptcha"]',
    'iframe[src*="hcaptcha"]',
    'iframe[src*="turnstile"]',
    '[class*="captcha"]',
    '[id*="captcha"]',
    '[data-sitekey]',
    '.g-recaptcha',
    '#cf-turnstile',
  ];

  for (const sel of indicators) {
    if (document.querySelector(sel)) return true;
  }

  return false;
}

export function isFieldEditable(el: HTMLElement): boolean {
  if ((el as HTMLInputElement).disabled) return false;
  if ((el as HTMLInputElement).readOnly) return false;
  if (el.getAttribute("aria-disabled") === "true") return false;
  if (el.getAttribute("contenteditable") === "false") return false;
  return true;
}
