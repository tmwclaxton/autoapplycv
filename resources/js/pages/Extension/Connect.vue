<script setup lang="ts">
import { Head } from '@inertiajs/vue3';
import { computed, onMounted, ref } from 'vue';

const props = defineProps<{
    extensionId: string;
    token: string;
    apiBase: string;
}>();

const CONNECT_SOURCE = 'autocvapply-extension-connect';
const BRIDGE_SOURCE = 'autocvapply-extension-auth-bridge';

const status = ref('Connecting your extension…');
const failed = ref(false);
const copied = ref(false);

const connectionJson = computed(() =>
    JSON.stringify(
        {
            token: props.token,
            api_base: props.apiBase,
        },
        null,
        2,
    ),
);

function markFailed(message: string): void {
    failed.value = true;
    status.value = message;
}

function markConnected(): void {
    status.value = 'Extension connected! You can close this tab.';
    window.setTimeout(() => window.close(), 1500);
}

async function copyConnectionJson(): Promise<void> {
    await navigator.clipboard.writeText(connectionJson.value);
    copied.value = true;
    window.setTimeout(() => {
        copied.value = false;
    }, 2000);
}

function connectViaAuthBridge(): void {
    let settled = false;
    let attempt = 0;
    const maxAttempts = 12;
    const retryMs = 400;

    const timeoutId = window.setTimeout(() => {
        if (settled) {
            return;
        }

        settled = true;
        window.removeEventListener('message', onBridgeMessage);
        markFailed(
            'Could not connect the extension automatically. Copy the connection JSON below and paste it into the extension sidebar.',
        );
    }, 6000);

    function settle(callback: () => void): void {
        if (settled) {
            return;
        }

        settled = true;
        window.clearTimeout(timeoutId);
        window.removeEventListener('message', onBridgeMessage);
        callback();
    }

    function onBridgeMessage(event: MessageEvent): void {
        if (event.source !== window || event.origin !== window.location.origin) {
            return;
        }

        const data = event.data as {
            source?: string;
            type?: string;
            success?: boolean;
            error?: string;
        };

        if (
            data?.source !== BRIDGE_SOURCE
            || data.type !== 'EXTENSION_AUTH_COMPLETE_RESULT'
        ) {
            return;
        }

        if (!data.success) {
            settle(() => {
                markFailed(
                    'Could not connect the extension automatically. Copy the connection JSON below and paste it into the extension sidebar.',
                );
            });

            return;
        }

        settle(() => {
            markConnected();
        });
    }

    function postConnectMessage(): void {
        window.postMessage(
            {
                source: CONNECT_SOURCE,
                type: 'EXTENSION_AUTH_COMPLETE',
                token: props.token,
                apiBase: props.apiBase,
            },
            window.location.origin,
        );
    }

    function scheduleAttempt(): void {
        if (settled || attempt >= maxAttempts) {
            return;
        }

        postConnectMessage();
        attempt += 1;
        window.setTimeout(scheduleAttempt, retryMs);
    }

    window.addEventListener('message', onBridgeMessage);
    scheduleAttempt();
}

onMounted(() => {
    connectViaAuthBridge();
});
</script>

<template>
    <Head title="Connect extension" />

    <div
        class="flex min-h-screen items-center justify-center bg-postbox-grey px-4 py-10"
    >
        <div
            class="w-full max-w-md border-2 border-postbox-navy bg-postbox-surface p-6 shadow-[4px_4px_0_rgb(27_54_93_/_18%)] sm:p-8"
        >
            <p class="postbox-badge mb-4 inline-flex">AutoCVApply extension</p>
            <h1 class="text-xl font-bold text-postbox-navy">
                {{ failed ? 'Almost there' : 'Connecting extension' }}
            </h1>
            <p class="mt-3 text-sm leading-relaxed text-muted-foreground">
                {{ status }}
            </p>

            <div v-if="failed" class="mt-5 space-y-3">
                <label
                    for="connection-json"
                    class="block text-xs font-semibold uppercase tracking-wide text-postbox-navy"
                >
                    Connection JSON
                </label>
                <textarea
                    id="connection-json"
                    readonly
                    rows="5"
                    class="w-full border-2 border-postbox-navy/20 bg-postbox-grey px-3 py-2 font-mono text-xs text-postbox-navy"
                    :value="connectionJson"
                />
                <button
                    type="button"
                    class="w-full border-2 border-postbox-navy bg-postbox-navy px-4 py-2 text-sm font-semibold text-white"
                    @click="copyConnectionJson"
                >
                    {{ copied ? 'Copied!' : 'Copy connection JSON' }}
                </button>
            </div>
        </div>
    </div>
</template>
