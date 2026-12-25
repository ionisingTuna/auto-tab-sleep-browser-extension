export interface Settings {
  enabled: boolean;
  minutes: number;
  sites: string[];
}
export interface SleepMode {
  automatic?: boolean;
  allowActive?: boolean;
  now?: number;
}
export type PopupCommand = { kind: 'state' | 'sleep-current' | 'sleep-others' | 'wake'; tabId: number };
export type SleepResult = { ok: true } | { ok: false; reason: string };
export type PopupState = {
  config: Settings;
  blocker: string | null;
  asleep: { id: number; title?: string }[];
};
export type BulkResult = { slept: number; skipped: number };
export type PopupReply = PopupState | SleepResult | BulkResult | { error: string };

export const DEFAULTS: Settings = Object.freeze({ enabled: true, minutes: 30, sites: [] });
export const maxMinutes = 1440;

export function normaliseSites(text: string): string[] {
  return [...new Set(text.split(/[\s,]+/).filter(Boolean).map(site => {
    const bare = site.replace(/^\*\./, '').replace(/^\./, '');
    if (!/^[a-z0-9\p{L}.\-]+\.?$/iu.test(bare) || bare.startsWith('.') || bare.includes('..')) {
      throw new Error('Enter hostnames only, such as example.org, without a path or port.');
    }
    const host = new URL(`https://${bare}`).hostname.replace(/\.$/, '');
    if (!host.split('.').every(label => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(label))) {
      throw new Error('One of the hostnames is invalid.');
    }
    return host;
  }))].sort();
}

export function validateSettings(settings: { enabled: boolean; minutes: number; siteText: string }): Settings {
  if (!Number.isInteger(settings.minutes) || settings.minutes < 1 || settings.minutes > maxMinutes) {
    throw new Error(`Use a whole number from 1 to ${maxMinutes} minutes.`);
  }
  return { enabled: settings.enabled === true, minutes: settings.minutes, sites: normaliseSites(settings.siteText) };
}

export function sleepBlocker(tab: chrome.tabs.Tab, settings: Settings, { automatic = false, allowActive = false, now = Date.now() }: SleepMode = {}): string | null {
  if (tab.discarded) return 'Already asleep';
  if (tab.pinned) return 'Pinned';
  if (tab.audible) return 'Playing audio';
  if (tab.active && !allowActive) return 'Active in its window';
  if (tab.incognito) return 'Private browsing tab';
  if (tab.status !== 'complete' || tab.pendingUrl) return 'Page loading';
  if (tab.autoDiscardable === false) return 'Protected by Chrome';
  let url;
  try { url = new URL(tab.url ?? ''); } catch { return 'Unsupported page'; }
  if (!['http:', 'https:'].includes(url.protocol)) return 'Unsupported page';
  const host = url.hostname.replace(/\.$/, '');
  if (settings.sites.some(site => host === site || host.endsWith(`.${site}`))) return 'On your keep-awake list';
  if (automatic && (!settings.enabled || tab.lastAccessed === undefined || !Number.isFinite(tab.lastAccessed) || now - tab.lastAccessed < settings.minutes * 60_000)) {
    return 'Not idle long enough';
  }
  return null;
}
