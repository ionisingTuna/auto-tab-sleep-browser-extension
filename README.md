# Auto Tab Sleep

Free memory without closing your tabs. Auto Tab Sleep is a Manifest V3 extension for Chrome. It runs locally with no accounts, external requests or runtime dependencies.

[Watch the 15-second demo](auto-tab-sleep-demo.mp4) · [View the source](https://github.com/ionisingTuna/auto-tab-sleep-browser-extension) · [Report an issue](https://github.com/ionisingTuna/auto-tab-sleep-browser-extension/issues)

## Screenshots

<img src="popup-preview.png" width="260" alt="Popup with automatic sleep state and buttons to sleep tabs"> <img src="settings-preview.png" width="400" alt="Settings with timeout and keep-awake list">

[View the sleeping tab list](sleeping-preview.png)

## Install from source

1. [Download the ZIP](https://github.com/ionisingTuna/auto-tab-sleep-browser-extension/archive/refs/heads/main.zip) and extract it.
2. Open `chrome://extensions/` in Chrome 121 or later and turn on **Developer mode**.
3. Select **Load unpacked** and choose the folder containing `manifest.json`.
4. Open the extension from Chrome's **Extensions** menu. Reload existing web tabs once if you want them to become eligible for sleep; the extension leaves tabs it cannot check alone.

This is a manual install, not a Chrome Web Store listing.

## Use

- **Automatic sleep** starts at 30 minutes idle. Change the timeout or pause it in **Settings**. Chrome checks about once a minute.
- Add hostnames such as `example.org` to **Keep awake**. This covers the exact host and its subdomains, but not sites with similar names.
- **Sleep current tab** switches to another awake tab in the same window (or opens a new tab) before sleeping the original. Chrome won't discard an active tab.
- **Sleep all other eligible tabs** works across windows. Tabs active in their own windows stay awake.
- **Wake** selects a sleeping tab and Chrome reloads it. You can also select that tab from the tab bar. Sleep is not a saved snapshot of page state.

Pinned, audible, private browsing and keep-awake tabs are skipped. So are pages that are still loading, pages Chrome marks protected, browser pages and tabs whose documents the extension cannot check. A user edit to a form field or editable area keeps that document awake until it is replaced, even after saving. The extension errs on the side of skipping tabs, but it cannot detect every custom editor, closed shadow DOM control or non-form page state. Add important editors to **Keep awake**. These protections apply to this extension's actions, not Chrome Memory Saver or other extensions.

## Privacy

Chrome lets the extension check normal HTTP and HTTPS pages, including embedded frames, for trusted edit events. It does not read form values, transmit data, or retain a browsing history. Settings stay in this Chrome profile. Tab and navigation permissions are used to identify eligible tabs, check their current documents and let Chrome sleep or wake them.

## Develop

Source files use strict TypeScript. The generated JavaScript is committed so you can load the extension from the source ZIP without Node.js. To change the extension, use Node.js 22 or later:

```sh
npm ci
npm run build
npm test
npm run check
```

Commit both the TypeScript sources and any generated JS changes. `npm run check` type-checks the source and detects drift between it and the committed browser files. Reload the extension in `chrome://extensions/` and reload any test tabs after changing the content script.
