/**
 * Bridges EXTENSION_AUTH_COMPLETE from the web Connect page to the background
 * script. Required for Firefox, which does not support externally_connectable.
 */

const CONNECT_SOURCE = 'autocvapply-extension-connect';
const BRIDGE_SOURCE = 'autocvapply-extension-auth-bridge';
const AUTH_COMPLETE_PATH = '/extension/login/complete';

function isLoopbackHostname(hostname) {
    return hostname === 'localhost'
        || hostname === '127.0.0.1'
        || hostname === '[::1]';
}

function originsMatch(pageOrigin, apiBase) {
    if (typeof pageOrigin !== 'string' || typeof apiBase !== 'string') {
        return false;
    }

    try {
        const page = new URL(pageOrigin);
        const api = new URL(apiBase);

        if (page.origin === api.origin) {
            return true;
        }

        if (
            isLoopbackHostname(page.hostname)
            && isLoopbackHostname(api.hostname)
            && page.protocol === api.protocol
            && page.port === api.port
        ) {
            return true;
        }
    } catch {
        return false;
    }

    return false;
}

function isAuthConnectPage() {
    return window.location.pathname.endsWith(AUTH_COMPLETE_PATH)
        || window.location.pathname.endsWith(`${AUTH_COMPLETE_PATH}/`);
}

if (!isAuthConnectPage()) {
    // Loaded on an unexpected URL; stay inert.
} else {
    document.documentElement.dataset.autocvapplyAuthBridge = 'ready';

    window.addEventListener('message', (event) => {
        if (event.origin !== window.location.origin) {
            return;
        }

        const data = event.data;

        if (
            !data
            || data.source !== CONNECT_SOURCE
            || data.type !== 'EXTENSION_AUTH_COMPLETE'
        ) {
            return;
        }

        if (!data.token || !data.apiBase) {
            postResult({ success: false, error: 'Invalid auth payload.' });

            return;
        }

        if (!originsMatch(event.origin, data.apiBase)) {
            postResult({ success: false, error: 'Origin mismatch.' });

            return;
        }

        const runtime = typeof chrome !== 'undefined' ? chrome.runtime : null;

        if (!runtime?.sendMessage) {
            postResult({ success: false, error: 'Extension runtime unavailable.' });

            return;
        }

        const payload = {
            type: 'EXTENSION_AUTH_COMPLETE',
            token: data.token,
            apiBase: data.apiBase,
        };

        if (typeof runtime.sendMessage.length === 'number' && runtime.sendMessage.length >= 2) {
            runtime.sendMessage(payload, (response) => {
                if (runtime.lastError) {
                    postResult({
                        success: false,
                        error: runtime.lastError.message,
                    });

                    return;
                }

                if (response?.error) {
                    postResult({ success: false, error: response.error });

                    return;
                }

                postResult({ success: true });
            });

            return;
        }

        runtime.sendMessage(payload)
            .then((response) => {
                if (response?.error) {
                    postResult({ success: false, error: response.error });

                    return;
                }

                postResult({ success: true });
            })
            .catch((error) => {
                postResult({
                    success: false,
                    error: error instanceof Error ? error.message : 'Extension message failed.',
                });
            });
    });
}

function postResult(payload) {
    window.postMessage(
        {
            source: BRIDGE_SOURCE,
            type: 'EXTENSION_AUTH_COMPLETE_RESULT',
            ...payload,
        },
        window.location.origin,
    );
}
