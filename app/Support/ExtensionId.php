<?php

namespace App\Support;

class ExtensionId
{
    /**
     * Chrome Web Store IDs are 32 lowercase a-z characters.
     * Firefox uses email-style (name@domain) or GUID IDs in braces.
     */
    public static function isValid(string $extensionId): bool
    {
        if ($extensionId === '' || strlen($extensionId) > 80) {
            return false;
        }

        if (preg_match('/^[a-z]{32}$/', $extensionId) === 1) {
            return true;
        }

        if (preg_match('/^[a-z0-9\-._]*@[a-z0-9\-._]+$/i', $extensionId) === 1) {
            return true;
        }

        return preg_match('/^\{[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\}$/i', $extensionId) === 1;
    }
}
