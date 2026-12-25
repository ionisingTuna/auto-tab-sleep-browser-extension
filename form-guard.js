"use strict";
(() => {
    let dirty = false;
    for (const name of ['beforeinput', 'input', 'change']) {
        window.addEventListener(name, event => {
            if (event.isTrusted && event.composedPath().some(node => node instanceof HTMLElement && (node.isContentEditable || node.matches('input, textarea, select'))))
                dirty = true;
        }, true);
    }
    // This isolated-world listener never reads or stores field values. Protection
    // is sticky for this document because we cannot verify that a site saved it.
    chrome.runtime.onMessage.addListener((message, sender, respond) => {
        if (sender.id === chrome.runtime.id && message?.kind === 'check-form-guard')
            respond({ dirty });
    });
})();
