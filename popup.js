const text = (id) => document.getElementById(id);
const button = (id) => document.querySelector(`button#${id}`);
const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
document.querySelector('.version').textContent = `v${chrome.runtime.getManifest().version}`;
const send = (message) => chrome.runtime.sendMessage(message);
const messageOf = (error) => error instanceof Error ? error.message : 'This action failed.';
async function update() {
    if (current?.id === undefined)
        return;
    const state = await send({ kind: 'state', tabId: current.id });
    if (!('config' in state))
        throw new Error('error' in state ? state.error : 'Tab state unavailable.');
    text('summary').textContent = state.config.enabled ? `Automatic sleep after ${state.config.minutes} min idle` : 'Automatic sleep is paused';
    button('current').disabled = !!state.blocker;
    text('reason').textContent = state.blocker || 'Switches to another tab first.';
    button('others').disabled = false;
    text('empty').hidden = !!state.asleep.length;
    text('asleep').replaceChildren(...state.asleep.map(({ id, title }) => {
        const row = document.createElement('li');
        const label = document.createElement('span');
        const wake = document.createElement('button');
        label.textContent = title || 'Untitled tab';
        wake.textContent = 'Wake';
        wake.setAttribute('aria-label', `Wake ${label.textContent}`);
        wake.addEventListener('click', () => act('wake', id));
        row.append(label, wake);
        return row;
    }));
}
async function act(kind, tabId = current?.id) {
    if (tabId === undefined)
        return;
    document.querySelectorAll('section button').forEach(control => { control.disabled = true; });
    text('status').textContent = 'Working…';
    try {
        const result = await send({ kind, tabId });
        if ('error' in result)
            throw new Error(result.error);
        if ('slept' in result)
            text('status').textContent = `Put ${result.slept} to sleep; left ${result.skipped} awake.`;
        else if ('ok' in result)
            text('status').textContent = result.ok ? (kind === 'wake' ? 'Tab opened.' : 'Tab put to sleep.') : result.reason;
        await update();
    }
    catch (error) {
        text('status').textContent = messageOf(error);
        try {
            await update();
        }
        catch { /* Preserve the error. */ }
    }
}
button('current').addEventListener('click', () => act('sleep-current'));
button('others').addEventListener('click', () => act('sleep-others'));
button('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
try {
    await update();
}
catch (error) {
    text('status').textContent = messageOf(error);
}
export {};
