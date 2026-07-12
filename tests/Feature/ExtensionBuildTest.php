<?php

namespace Tests\Feature;

use Tests\TestCase;
use ZipArchive;

class ExtensionBuildTest extends TestCase
{
    public function test_extension_build_produces_chrome_and_firefox_download_zips(): void
    {
        $root = base_path();
        $result = 0;
        $output = [];
        exec('node scripts/build-extension.mjs 2>&1', $output, $result);

        $this->assertSame(0, $result, implode("\n", $output));

        $chromeZip = public_path('extension/autoapplycv-chrome.zip');
        $firefoxZip = public_path('extension/autoapplycv-firefox.zip');
        $legacyZip = public_path('extension/autoapplycv.zip');

        $this->assertFileExists($chromeZip);
        $this->assertFileExists($firefoxZip);
        $this->assertFileExists($legacyZip);

        $firefoxManifest = $this->readManifestFromZip($firefoxZip);
        $this->assertSame(
            'autocvapply@autocvapply.com',
            $firefoxManifest['browser_specific_settings']['gecko']['id'] ?? null,
        );
        $this->assertSame('121.0', $firefoxManifest['browser_specific_settings']['gecko']['strict_min_version'] ?? null);
        $this->assertSame(['background.js'], $firefoxManifest['background']['scripts'] ?? null);
        $this->assertArrayNotHasKey('service_worker', $firefoxManifest['background'] ?? []);
        $this->assertContains('alarms', $firefoxManifest['permissions'] ?? []);
        $this->assertNotContains('sidePanel', $firefoxManifest['permissions'] ?? []);
        $this->assertArrayNotHasKey('side_panel', $firefoxManifest);
        $this->assertSame('sidepanel.html', $firefoxManifest['sidebar_action']['default_panel'] ?? null);
        $this->assertSame(['<all_urls>'], $firefoxManifest['host_permissions'] ?? null);
        $this->assertSame(
            "script-src 'self'; object-src 'self'; connect-src 'self' ws://127.0.0.1:7432 ws://localhost:7432 http://127.0.0.1:8000 http://localhost:8000 https:;",
            $firefoxManifest['content_security_policy']['extension_pages'] ?? null,
        );
        $this->assertArrayNotHasKey('externally_connectable', $firefoxManifest);
        $this->assertFileExists(base_path('extension/dist-firefox/LOAD-IN-FIREFOX.txt'));
        $this->assertDirectoryExists(base_path('extension/dist-firefox'));

        $chromeManifest = $this->readManifestFromZip($chromeZip);
        $this->assertArrayNotHasKey('browser_specific_settings', $chromeManifest);
        $this->assertArrayNotHasKey('default_popup', $chromeManifest['action'] ?? []);
        $this->assertArrayNotHasKey('scripts', $chromeManifest['background'] ?? []);
        $this->assertSame('background.js', $chromeManifest['background']['service_worker'] ?? null);
        $this->assertSame('sidepanel.html', $chromeManifest['side_panel']['default_path'] ?? null);
        $this->assertSame('icons/icon32.png', $chromeManifest['icons']['32'] ?? null);
    }

    /**
     * @return array<string, mixed>
     */
    private function readManifestFromZip(string $path): array
    {
        $zip = new ZipArchive;
        $this->assertTrue($zip->open($path));

        $manifest = $zip->getFromName('manifest.json');
        $zip->close();

        $this->assertIsString($manifest);

        return json_decode($manifest, true, flags: JSON_THROW_ON_ERROR);
    }
}
