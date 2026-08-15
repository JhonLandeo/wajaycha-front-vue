<template>
    <div class="p-5 max-w-2xl">
        <header class="mb-6">
            <h1 class="text-2xl font-black tracking-tight text-gray-900 dark:text-neutral-100">
                Vincular Telegram
            </h1>
            <p class="mt-2 text-sm text-gray-500 dark:text-neutral-400">
                Envía tus comprobantes al bot y se registran solos. Solo necesitas vincular tu cuenta una vez.
            </p>
        </header>

        <p v-if="checking" class="mb-6 text-sm text-gray-500 dark:text-neutral-400" role="status">
            Comprobando si tu cuenta ya está vinculada…
        </p>

        <section v-else-if="isLinked"
            class="mb-6 rounded-2xl border border-primary/30 bg-primary/5 p-4"
            aria-live="polite">
            <div class="flex items-start gap-3">
                <v-icon name="ri-checkbox-circle-line" scale="1.2" class="text-primary shrink-0 mt-0.5" />
                <div>
                    <h2 class="text-sm font-bold text-gray-900 dark:text-neutral-100">
                        Tu cuenta ya está vinculada
                    </h2>
                    <ul class="mt-1 space-y-0.5 text-sm text-gray-600 dark:text-neutral-300">
                        <li v-for="identity in telegramIdentities" :key="identity.linked_at">
                            Vinculada el {{ formatLinkedAt(identity.linked_at) }}
                        </li>
                    </ul>
                    <p class="mt-2 text-sm text-gray-600 dark:text-neutral-300">
                        Mándale al bot la foto de tu comprobante, o escríbele cuánto gastaste.
                    </p>
                </div>
            </div>
        </section>

        <p v-if="identitiesError" role="alert" class="mb-6 text-sm text-amber-600 dark:text-amber-500">
            {{ identitiesError }} Puedes generar un enlace igual.
        </p>

        <ol v-if="!isLinked"
            class="mb-6 space-y-2 list-decimal list-inside text-sm text-gray-600 dark:text-neutral-300">
            <li>Genera tu enlace de vinculación.</li>
            <li>Ábrelo en Telegram y pulsa <span class="font-bold">Iniciar</span>.</li>
            <li>Mándale la foto de tu comprobante, o escríbele cuánto gastaste.</li>
        </ol>

        <button type="button" class="btn-primary w-full sm:w-auto" :disabled="loading" @click="generate">
            <v-icon name="ri-telegram-fill" scale="1.1" />
            {{ buttonLabel }}
        </button>

        <p v-if="error" role="alert" class="mt-4 text-sm text-red-500">
            {{ error }}
        </p>

        <section v-if="link"
            class="mt-6 rounded-2xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 shadow-sm">
            <div class="flex items-center justify-between gap-3">
                <h2 class="text-sm font-bold text-gray-900 dark:text-neutral-100">Tu enlace</h2>
                <span v-if="!isExpired"
                    class="rounded-xl bg-primary/10 px-3 py-1 text-xs font-bold text-primary tabular-nums"
                    aria-live="polite">
                    Vence en {{ countdown }}
                </span>
                <span v-else class="rounded-xl bg-red-50 dark:bg-red-900/10 px-3 py-1 text-xs font-bold text-red-500"
                    role="status">
                    Vencido
                </span>
            </div>

            <p v-if="!isExpired"
                class="mt-3 break-all rounded-xl bg-gray-50 dark:bg-neutral-900 p-3 font-mono text-xs text-gray-700 dark:text-neutral-300">
                {{ link.deep_link }}
            </p>
            <p v-else class="mt-3 text-sm text-gray-500 dark:text-neutral-400">
                Este enlace ya no sirve. Genera uno nuevo y ábrelo en los próximos 15 minutos.
            </p>

            <div v-if="!isExpired" class="mt-4 flex flex-col sm:flex-row gap-3">
                <a :href="link.deep_link" target="_blank" rel="noopener noreferrer" class="btn-primary">
                    <v-icon name="ri-telegram-fill" scale="1.1" />
                    Abrir en Telegram
                </a>
                <button type="button" @click="copy" class="btn-outline">
                    <v-icon name="hi-clipboard-copy" scale="1.1" />
                    Copiar enlace
                </button>
            </div>

            <p v-if="!isExpired" class="mt-4 text-xs text-gray-500 dark:text-neutral-400">
                No compartas este enlace. Quien lo abra vincula <span class="font-bold">su</span> Telegram a tu cuenta.
            </p>

            <!-- Telegram never tells this app that the user finished. Without this
                 the screen would keep claiming "no vinculado" until a reload. -->
            <button type="button" :disabled="checking" @click="loadIdentities"
                class="mt-4 text-sm font-bold text-primary hover:underline disabled:opacity-50">
                Ya lo hice, comprobar
            </button>
        </section>
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import { useChannelLink } from "@/composables/useChannelLink";

const {
    loading,
    error,
    link,
    isExpired,
    countdown,
    generate,
    copy,
    checking,
    identitiesError,
    telegramIdentities,
    isLinked,
    loadIdentities
} = useChannelLink();

const buttonLabel = computed(() => {
    if (loading.value) return 'Generando…';
    if (link.value) return 'Generar uno nuevo';

    // Linking a second Telegram account is legitimate — the unique index is on
    // (channel, external_id), not on (user_id, channel) — so the button stays,
    // it just stops pretending this is the first time.
    return isLinked.value ? 'Vincular otra cuenta' : 'Generar enlace';
});

const formatLinkedAt = (iso: string) =>
    new Date(iso).toLocaleDateString('es-PE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
</script>
