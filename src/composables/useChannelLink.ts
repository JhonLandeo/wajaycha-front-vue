import { computed, onMounted, onUnmounted, ref, type Ref } from "vue";
import { useToast } from "vue-toastification";
import ChannelLinkRepository from "@/repositories/ChannelLinkRepository";
import type {
    IChannelIdentity,
    IChannelIdentityList,
    IChannelLinkToken
} from "@/interfaces/IChannelLink";

const TICK_MS = 1000;
const TELEGRAM = 'telegram';

export function useChannelLink() {
    const toast = useToast();

    const loading = ref(false);
    const error = ref<string | null>(null);
    const link: Ref<IChannelLinkToken | null> = ref(null);
    const secondsLeft = ref(0);

    const checking = ref(false);
    const identitiesError = ref<string | null>(null);
    const identities: Ref<IChannelIdentity[]> = ref([]);

    let ticker: ReturnType<typeof setInterval> | null = null;

    /**
     * `channel_identities` is unique on (channel, external_id), not on
     * (user_id, channel), so a user can hold more than one Telegram account.
     * The screen asks "am I reachable at all", which is a count, not a flag.
     */
    const telegramIdentities = computed(() =>
        identities.value.filter((identity) => identity.channel === TELEGRAM)
    );

    const isLinked = computed(() => telegramIdentities.value.length > 0);

    const isExpired = computed(() => link.value !== null && secondsLeft.value <= 0);

    const countdown = computed(() => {
        const total = Math.max(secondsLeft.value, 0);

        return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
    });

    const stopTicker = () => {
        if (ticker !== null) {
            clearInterval(ticker);
            ticker = null;
        }
    };

    const remainingFor = (expiresAt: string) =>
        Math.max(Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000), 0);

    /**
     * An expired link looks exactly like a live one, and the user only finds out
     * when Telegram answers "ese enlace no es válido". The countdown exists so
     * the view can say it first.
     */
    const startTicker = (expiresAt: string) => {
        stopTicker();
        secondsLeft.value = remainingFor(expiresAt);

        ticker = setInterval(() => {
            secondsLeft.value = remainingFor(expiresAt);

            if (secondsLeft.value <= 0) {
                stopTicker();
            }
        }, TICK_MS);
    };

    /**
     * Asks the API what the account is already reachable on.
     *
     * Failing this must never block minting a link: not knowing whether you are
     * linked is a worse reason to refuse than the risk of one redundant token.
     */
    const loadIdentities = async () => {
        checking.value = true;
        identitiesError.value = null;

        try {
            const { data } = await ChannelLinkRepository.identities();
            identities.value = (data as IChannelIdentityList).data;
        } catch {
            identities.value = [];
            identitiesError.value = 'No pudimos comprobar si tu cuenta ya está vinculada.';
        } finally {
            checking.value = false;
        }
    };

    const generate = async () => {
        loading.value = true;
        error.value = null;

        try {
            const { data } = await ChannelLinkRepository.issue();
            link.value = data as IChannelLinkToken;
            startTicker(link.value.expires_at);
        } catch {
            // The previous link is dropped rather than left on screen: after a
            // failed retry the user cannot tell which of the two is still valid.
            link.value = null;
            stopTicker();
            error.value = 'No pudimos generar tu enlace. Intenta de nuevo.';
        } finally {
            loading.value = false;
        }
    };

    const copy = async () => {
        if (!link.value || isExpired.value) {
            return;
        }

        try {
            await navigator.clipboard.writeText(link.value.deep_link);
            toast.success('Enlace copiado', { timeout: 2000 });
        } catch {
            // The Clipboard API needs a secure context; over plain http it is
            // either absent or rejects. The link is on screen either way.
            toast.error('Tu navegador no permitió copiar. Selecciona el enlace y cópialo a mano.');
        }
    };

    onMounted(loadIdentities);
    onUnmounted(stopTicker);

    return {
        loading,
        error,
        link,
        secondsLeft,
        isExpired,
        countdown,
        generate,
        copy,
        checking,
        identitiesError,
        telegramIdentities,
        isLinked,
        loadIdentities,
    };
}
