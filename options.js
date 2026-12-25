import { DEFAULTS, validateSettings } from './policy.mjs';
const enabled = document.querySelector('#enabled');
const minutes = document.querySelector('#minutes');
const sites = document.querySelector('#sites');
const status = document.getElementById('status');
const form = document.querySelector('form');
const save = form.querySelector('button');
document.querySelector('.version').textContent = `v${chrome.runtime.getManifest().version}`;
try {
    const saved = await chrome.storage.local.get({ ...DEFAULTS });
    enabled.checked = saved.enabled === true;
    minutes.value = String(saved.minutes);
    sites.value = Array.isArray(saved.sites) ? saved.sites.join('\n') : '';
    save.disabled = false;
}
catch {
    status.textContent = 'Settings could not be loaded.';
}
form.addEventListener('submit', async (event) => {
    event.preventDefault();
    save.disabled = true;
    try {
        const data = validateSettings({ enabled: enabled.checked, minutes: minutes.valueAsNumber, siteText: sites.value });
        await chrome.storage.local.set(data);
        sites.value = data.sites.join('\n');
        status.textContent = 'Settings saved.';
    }
    catch (error) {
        status.textContent = error instanceof Error ? error.message : 'Settings could not be saved.';
    }
    finally {
        save.disabled = false;
    }
});
