<template>
    <div class="p-5 max-w-2xl">
        <header class="mb-6">
            <h1 class="text-2xl font-black tracking-tight text-ink">
                Vincular Telegram
            </h1>
            <p class="mt-2 text-sm text-ink-muted">
                Envía tus comprobantes al bot y se registran solos. Solo necesitas vincular tu cuenta una vez.
            </p>
        </header>

        <p v-if="checking" class="mb-6 text-sm text-ink-muted" role="status">
            Comprobando si tu cuenta ya está vinculada…
        </p>

        <section v-else-if="isLinked"
            class="mb-6 rounded-2xl border border-action/30 bg-action/5 p-4"
            aria-live="polite">
            <div class="flex items-start gap-3">
                <v-icon name="ri-checkbox-circle-line" scale="1.2" class="text-action-strong shrink-0 mt-0.5" />
                <div>
                    <h2 class="text-sm font-bold text-ink">
                        Tu cuenta ya está vinculada
                    </h2>
                    <ul class="mt-1 space-y-0.5 text-sm text-ink-soft">
                        <li v-for="identity in telegramIdentities" :key="identity.linked_at">
                            Vinculada el {{ formatLinkedAt(identity.linked_at) }}
                        </li>
                    </ul>
                    <p class="mt-2 text-sm text-ink-soft">
                        Mándale al bot la foto de tu comprobante, o escríbele cuánto gastaste.
                    </p>
                </div>
            </div>
        </section>

        <p v-if="identitiesError" role="alert" class="mb-6 text-sm text-warning">
            {{ identitiesError }} Puedes generar un enlace igual.
        </p>

        <ol v-if="!isLinked"
            class="mb-6 space-y-2 list-decimal list-inside text-sm text-ink-soft">
            <li>Genera tu enlace de vinculación.</li>
            <li>Ábrelo en Telegram y pulsa <span class="font-bold">Iniciar</span>.</li>
            <li>Mándale la foto de tu comprobante, o escríbele cuánto gastaste.</li>
        </ol>

        <Button :loading="loading" @click="generate">
            <template #leading>
                <v-icon name="ri-telegram-fill" scale="1.1" />
            </template>
            {{ buttonLabel }}
        </Button>

        <p v-if="error" role="alert" class="mt-4 text-sm text-danger">
            {{ error }}
        </p>

        <Card v-if="link" padding="none" class="mt-6 p-4">
            <div class="flex items-center justify-between gap-3">
                <h2 class="text-sm font-bold text-ink">Tu enlace</h2>
                <span v-if="!isExpired"
                    class="rounded-xl bg-action/10 px-3 py-1 text-xs font-bold text-action-strong tabular-nums"
                    aria-live="polite">
                    Vence en {{ countdown }}
                </span>
                <span v-else class="rounded-xl bg-danger/10 px-3 py-1 text-xs font-bold text-danger"
                    role="status">
                    Vencido
                </span>
            </div>

            <p v-if="!isExpired"
                class="mt-3 break-all rounded-xl bg-surface-raised p-3 font-mono text-xs text-ink-soft">
                {{ link.deep_link }}
            </p>
            <p v-else class="mt-3 text-sm text-ink-muted">
                Este enlace ya no sirve. Genera uno nuevo y ábrelo en los próximos 15 minutos.
            </p>

            <div v-if="!isExpired" class="mt-4 flex flex-col sm:flex-row gap-3">
                <a :href="link.deep_link" target="_blank" rel="noopener noreferrer"
                    class="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-action-solid px-6 text-sm font-bold text-white shadow-lg shadow-action/20 hover:shadow-action/40">
                    <v-icon name="ri-telegram-fill" scale="1.1" />
                    Abrir en Telegram
                </a>
                <Button variant="outline" @click="copy">
                    <template #leading>
                        <v-icon name="hi-clipboard-copy" scale="1.1" />
                    </template>
                    Copiar enlace
                </Button>
            </div>

            <p v-if="!isExpired" class="mt-4 text-xs text-ink-muted">
                No compartas este enlace. Quien lo abra vincula <span class="font-bold">su</span> Telegram a tu cuenta.
            </p>

            <!-- Telegram never tells this app that the user finished. Without this
                 the screen would keep claiming "no vinculado" until a reload. -->
            <Button variant="ghost" size="sm" :disabled="checking" class="mt-4" @click="loadIdentities">
                Ya lo hice, comprobar
            </Button>
        </Card>
    </div>
</template>

<script lang="ts" setup>
import { computed } from "vue";
import Button from "@/components/Button.vue";
import Card from "@/components/Card.vue";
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
