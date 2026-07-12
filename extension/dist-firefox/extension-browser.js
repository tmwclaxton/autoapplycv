/**
 * Browser detection for dual Chrome/Firefox extension builds.
 */
export function isFirefoxExtension() {
    try {
        return Boolean(chrome.runtime.getManifest().browser_specific_settings?.gecko);
    } catch {
        return false;
    }
}

export function getExtensionBrowser() {
    return isFirefoxExtension() ? 'firefox' : 'chrome';
}

export function getSidebarApi() {
    if (chrome.sidePanel?.open) {
        return chrome.sidePanel;
    }

    if (chrome.sidebarAction?.open) {
        return chrome.sidebarAction;
    }

    return null;
}
