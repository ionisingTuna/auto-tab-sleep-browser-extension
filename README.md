# Auto Tab Sleep

A small Chrome extension that puts idle tabs to sleep without closing them. It's a standalone Manifest V3 project with no dependencies, service accounts or external requests.

## Install from source

1. Download or clone this repository and unzip it if needed. If the initial pull request is still open, use the `initial-extension` branch instead of `main`.
2. Open `chrome://extensions/` in Chrome 121 or later and turn on **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open the extension from Chrome's **Extensions** menu. Reload existing web tabs once if you want them to become eligible for sleep; the extension leaves tabs it cannot check alone.

## Use

- **Automatic sleep** starts at 30 minutes idle. Change the timeout or pause it in **Settings**. Chrome's timer checks about once a minute; sleep is not exact to the second.
- Add hostnames such as `example.org` to **Keep awake**. This covers the exact host and its subdomains, but not other sites with similar names.
- **Sleep current tab** switches to another awake tab in the same window (or opens a new tab) before sleeping the original. Chrome won't discard an active tab.
- **Sleep all other eligible tabs** works across windows. Tabs active in their own windows stay awake.
- **Wake** selects a sleeping tab and Chrome reloads it. You can also select that tab from the tab bar. Sleep is not a saved snapshot of page state.

Pinned, audible, private browsing and keep-awake tabs are skipped. So are pages that are still loading, pages Chrome marks protected, browser pages and tabs whose documents the extension cannot check. A user edit to a form field or editable area keeps that document awake until it is replaced, even after saving. The extension errs on the side of skipping tabs, but it cannot detect every custom editor, closed shadow DOM control or non-form page state. Add important editors to **Keep awake**. These protections apply to this extension's actions, not Chrome Memory Saver or other extensions.

## Privacy

Chrome lets the extension check normal HTTP and HTTPS pages, including embedded frames, for trusted edit events. It does not read form values, transmit data, or retain a browsing history. Settings stay in this Chrome profile. Tab and navigation permissions are used to identify eligible tabs, check their current documents and let Chrome sleep or wake them.

## Develop

Use Node.js 22 or later. Run `node --test policy.test.mjs` and `for f in *.js *.mjs; do node --check "$f" || exit; done`. No build step is needed. Reload the extension in `chrome://extensions/` and reload any test tabs after changing the content script.
