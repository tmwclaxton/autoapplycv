/**
 * Compare the page origin with the extension API base URL.
 * Treats localhost and 127.0.0.1 as equivalent on the same port.
 */
export function isLoopbackHostname(hostname) {
    return hostname === 'localhost'
        || hostname === '127.0.0.1'
        || hostname === '[::1]';
}

export function originsMatch(pageOrigin, apiBase) {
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

if (typeof globalThis !== 'undefined') {
    globalThis.AutoCVApplyApiOrigin = {
        isLoopbackHostname,
        originsMatch,
    };
}
