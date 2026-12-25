const find = id => document.getElementById(id);
const [current] = await chrome.tabs.query({ active: true, currentWindow: true });
document.querySelector('.version').textContent = `v${chrome.runtime.getManifest().version}`;

async function update() {
  if (!current) return;
  const state = await chrome.runtime.sendMessage({ kind: 'state', tabId: current.id });
  if (state.error) throw new Error(state.error);
  find('summary').textContent = state.config.enabled ? `Automatic sleep after ${state.config.minutes} min idle` : 'Automatic sleep is paused';
  find('current').disabled = !!state.blocker;
  find('reason').textContent = state.blocker || 'Switches to another tab first.';
  find('others').disabled = false;
  find('empty').hidden = !!state.asleep.length;
  find('asleep').replaceChildren(...state.asleep.map(({ id, title }) => {
    const row = document.createElement('li');
    const label = document.createElement('span');
    const button = document.createElement('button');
    label.textContent = title || 'Untitled tab';
    button.textContent = 'Wake';
    button.setAttribute('aria-label', `Wake ${label.textContent}`);
    button.addEventListener('click', () => act('wake', id));
    row.append(label, button);
    return row;
  }));
}

async function act(kind, tabId = current?.id) {
  document.querySelectorAll('section button').forEach(button => { button.disabled = true; });
  find('status').textContent = 'Working…';
  try {
    const result = await chrome.runtime.sendMessage({ kind, tabId });
    if (result.error) throw new Error(result.error);
    find('status').textContent = kind === 'sleep-others'
      ? `Put ${result.slept} to sleep; left ${result.skipped} awake.`
      : result.ok ? (kind === 'wake' ? 'Tab opened.' : 'Tab put to sleep.') : result.reason;
    await update();
  } catch (error) { find('status').textContent = error.message; }
}
find('current').addEventListener('click', () => act('sleep-current'));
find('others').addEventListener('click', () => act('sleep-others'));
find('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
try { await update(); } catch (error) { find('status').textContent = error.message; }
