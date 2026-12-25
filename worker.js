import { DEFAULTS, sleepBlocker } from './policy.mjs';
const alarmName = 'idle-tabs';
let tail = Promise.resolve();
function queue(task) {
    const next = tail.then(task);
    tail = next.then(() => undefined, (error) => console.warn('Auto Tab Sleep:', error instanceof Error ? error.message : String(error)));
    return next;
}
async function settings() {
    const data = await chrome.storage.local.get({ ...DEFAULTS });
    return { enabled: data.enabled === true, minutes: Number(data.minutes), sites: Array.isArray(data.sites) ? data.sites.filter((site) => typeof site === 'string') : [] };
}
async function syncAlarm() {
    if (!(await settings()).enabled) {
        await chrome.alarms.clear(alarmName);
    }
    else if (!await chrome.alarms.get(alarmName)) {
        await chrome.alarms.create(alarmName, { periodInMinutes: 1 });
    }
}
chrome.runtime.onInstalled.addListener(() => queue(syncAlarm));
chrome.runtime.onStartup.addListener(() => queue(syncAlarm));
chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.enabled)
        queue(syncAlarm);
});
async function activeDocuments(tabId) {
    const frames = await chrome.webNavigation.getAllFrames({ tabId });
    if (!frames?.length || frames.some(frame => !frame.documentId))
        return [];
    return frames.filter(frame => frame.documentLifecycle === 'active');
}
async function formBlocker(tabId, url) {
    try {
        if (!url)
            return 'Page could not be checked';
        const frames = await activeDocuments(tabId);
        if (!frames.some(frame => frame.frameId === 0 && frame.url.split('#')[0] === url.split('#')[0]))
            return 'Page could not be checked';
        const result = await Promise.all(frames.map(({ documentId }) => new Promise(resolve => {
            const timer = setTimeout(() => resolve(null), 1200);
            chrome.tabs.sendMessage(tabId, { kind: 'check-form-guard' }, { documentId })
                .then((value) => resolve(value && typeof value === 'object' && 'dirty' in value && typeof value.dirty === 'boolean' ? { dirty: value.dirty } : null), () => resolve(null)).finally(() => clearTimeout(timer));
        })));
        if (result.some(reply => reply?.dirty === true))
            return 'Edited form or text field';
        const after = await activeDocuments(tabId);
        if (result.some(reply => reply?.dirty !== false) || after.length !== frames.length ||
            after.some(frame => !frames.some(before => before.documentId === frame.documentId)))
            return 'Page could not be checked';
        return null;
    }
    catch {
        return 'Page could not be checked';
    }
}
async function sleep(tabId, config, mode, beforeDiscard) {
    try {
        const tab = await chrome.tabs.get(tabId);
        const blocker = sleepBlocker(tab, config, { ...mode, allowActive: !!beforeDiscard }) || await formBlocker(tabId, tab.url);
        if (blocker)
            return { ok: false, reason: blocker };
        if (beforeDiscard && tab.active) {
            await beforeDiscard(tab);
            return sleep(tabId, config, mode);
        }
        const fresh = await chrome.tabs.get(tabId);
        const reason = sleepBlocker(fresh, config, mode);
        if (reason || fresh.url !== tab.url)
            return { ok: false, reason: reason || 'Page changed' };
        const result = await chrome.tabs.discard(tabId);
        return result?.discarded ? { ok: true } : { ok: false, reason: 'Chrome did not put this tab to sleep' };
    }
    catch {
        return { ok: false, reason: 'Tab unavailable' };
    }
}
async function switchAway(tab) {
    const alternatives = (await chrome.tabs.query({ windowId: tab.windowId }))
        .filter(candidate => candidate.id !== tab.id && !candidate.discarded && candidate.id !== undefined)
        .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0));
    if (alternatives[0]?.id !== undefined)
        await chrome.tabs.update(alternatives[0].id, { active: true });
    else
        await chrome.tabs.create({ windowId: tab.windowId, active: true });
}
async function sleepOthers(currentId, config, automatic = false) {
    const tabs = await chrome.tabs.query({});
    let slept = 0;
    let skipped = 0;
    for (const tab of tabs) {
        if (tab.id === undefined || tab.id === currentId || tab.discarded)
            continue;
        const currentConfig = automatic ? await settings() : config;
        if (automatic && !currentConfig.enabled)
            break;
        const result = await sleep(tab.id, currentConfig, { automatic });
        if (result.ok)
            slept++;
        else
            skipped++;
    }
    return { slept, skipped };
}
chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === alarmName)
        queue(async () => {
            const config = await settings();
            if (config.enabled)
                await sleepOthers(null, config, true);
        });
});
async function dispatch(message) {
    const config = await settings();
    switch (message.kind) {
        case 'state': {
            const current = await chrome.tabs.get(message.tabId).catch(() => null);
            const blocker = current ? sleepBlocker(current, config, { allowActive: true }) || await formBlocker(message.tabId, current.url) : 'Tab unavailable';
            const asleep = (await chrome.tabs.query({ discarded: true })).flatMap(({ id, title }) => id === undefined ? [] : [{ id, title }]);
            return { config, blocker, asleep };
        }
        case 'sleep-current': return sleep(message.tabId, config, {}, switchAway);
        case 'sleep-others': return sleepOthers(message.tabId, config);
        case 'wake': {
            const tab = await chrome.tabs.update(message.tabId, { active: true });
            if (tab)
                await chrome.windows.update(tab.windowId, { focused: true });
            return { ok: true };
        }
        default: return { error: 'Unknown action' };
    }
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('popup.html'))
        return;
    if (!message || !Number.isInteger(message.tabId)) {
        respond({ error: 'No tab selected.' });
        return;
    }
    const job = message.kind === 'state' ? dispatch(message) : queue(() => dispatch(message));
    job.then(respond, () => respond({ error: 'This action could not finish. Try again.' }));
    return true;
});
queue(syncAlarm);
