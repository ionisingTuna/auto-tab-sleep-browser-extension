import { DEFAULTS, validateSettings } from './policy.mjs';
const find = id => document.getElementById(id);
const form = document.querySelector('form');
const save = form.querySelector('button');
document.querySelector('.version').textContent = `v${chrome.runtime.getManifest().version}`;
try {
  const { enabled, minutes, sites } = await chrome.storage.local.get(DEFAULTS);
  find('enabled').checked = enabled;
  find('minutes').value = minutes;
  find('sites').value = sites.join('\n');
  save.disabled = false;
} catch { find('status').textContent = 'Settings could not be loaded.'; }
form.addEventListener('submit', async event => {
  event.preventDefault();
  save.disabled = true;
  try {
    const data = validateSettings({ enabled: find('enabled').checked, minutes: find('minutes').valueAsNumber, siteText: find('sites').value });
    await chrome.storage.local.set(data);
    find('sites').value = data.sites.join('\n');
    find('status').textContent = 'Settings saved.';
  } catch (error) { find('status').textContent = error.message; }
  finally { save.disabled = false; }
});
