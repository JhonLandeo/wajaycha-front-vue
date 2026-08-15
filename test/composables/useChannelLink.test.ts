import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { withSetup } from '../helpers/withSetup';
import ChannelLinkRepository from '@/repositories/ChannelLinkRepository';
import { useChannelLink } from '@/composables/useChannelLink';

const { toast } = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

vi.mock('vue-toastification', () => ({ useToast: () => toast }));

vi.mock('@/repositories/ChannelLinkRepository', () => ({
  default: { issue: vi.fn(), identities: vi.fn() }
}));

const issueMock = ChannelLinkRepository.issue as Mock;
const identitiesMock = ChannelLinkRepository.identities as Mock;

const linkedTelegram = (linkedAt = '2026-08-01T12:00:00.000Z') => ({
  data: { data: [{ channel: 'telegram', linked_at: linkedAt }] }
});

const NOW = new Date('2026-08-09T10:00:00.000Z');
const DEEP_LINK = 'https://t.me/wajaycha_bot?start=abc123';

const tokenExpiringIn = (minutes: number) => ({
  data: {
    deep_link: DEEP_LINK,
    expires_at: new Date(NOW.getTime() + minutes * 60_000).toISOString()
  }
});

const writeText = vi.fn();

describe('useChannelLink', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Only the interval and the clock are faked: `flushPromises` resolves on a
    // real timer and would never settle if setTimeout were mocked too.
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    vi.setSystemTime(NOW);

    identitiesMock.mockResolvedValue({ data: { data: [] } });

    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('exposes the deep link the API issued', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ link, generate, loading }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();

    expect(link.value?.deep_link).toBe(DEEP_LINK);
    expect(loading.value).toBe(false);
  });

  it('counts down towards the expiry the API set', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ countdown, generate }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();

    expect(countdown.value).toBe('15:00');

    vi.advanceTimersByTime(90_000);

    expect(countdown.value).toBe('13:30');
  });

  it('marks the link expired once its window closes', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ isExpired, generate }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();

    expect(isExpired.value).toBe(false);

    vi.advanceTimersByTime(15 * 60_000);

    expect(isExpired.value).toBe(true);
  });

  it('drops the previous link when a retry fails, so no dead link stays on screen', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ link, error, generate }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();
    expect(link.value).not.toBeNull();

    issueMock.mockRejectedValue(new Error('500'));

    await generate();
    await flushPromises();

    expect(link.value).toBeNull();
    expect(error.value).toBe('No pudimos generar tu enlace. Intenta de nuevo.');
  });

  it('copies the deep link to the clipboard', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ generate, copy }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();
    await copy();

    expect(writeText).toHaveBeenCalledWith(DEEP_LINK);
    expect(toast.success).toHaveBeenCalled();
  });

  it('reports the failure when the browser refuses the clipboard', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));
    writeText.mockRejectedValue(new Error('not allowed'));

    const [{ generate, copy }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();
    await copy();

    expect(toast.error).toHaveBeenCalled();
  });

  it('refuses to copy an expired link', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ generate, copy }] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();

    vi.advanceTimersByTime(15 * 60_000);
    await copy();

    expect(writeText).not.toHaveBeenCalled();
  });

  it('asks on mount whether the account is already linked', async () => {
    identitiesMock.mockResolvedValue(linkedTelegram());

    const [{ isLinked, telegramIdentities }] = withSetup(() => useChannelLink());
    await flushPromises();

    expect(isLinked.value).toBe(true);
    expect(telegramIdentities.value).toHaveLength(1);
  });

  it('does not count a WhatsApp identity as a linked Telegram account', async () => {
    identitiesMock.mockResolvedValue({
      data: { data: [{ channel: 'whatsapp', linked_at: '2026-08-01T12:00:00.000Z' }] }
    });

    const [{ isLinked }] = withSetup(() => useChannelLink());
    await flushPromises();

    expect(isLinked.value).toBe(false);
  });

  it('reports every Telegram identity, since a user may hold more than one', async () => {
    identitiesMock.mockResolvedValue({
      data: {
        data: [
          { channel: 'telegram', linked_at: '2026-08-01T12:00:00.000Z' },
          { channel: 'telegram', linked_at: '2026-08-05T12:00:00.000Z' }
        ]
      }
    });

    const [{ telegramIdentities }] = withSetup(() => useChannelLink());
    await flushPromises();

    expect(telegramIdentities.value).toHaveLength(2);
  });

  it('still lets the user mint a link when the linked check fails', async () => {
    identitiesMock.mockRejectedValue(new Error('500'));
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ identitiesError, isLinked, link, generate }] = withSetup(() => useChannelLink());
    await flushPromises();

    expect(identitiesError.value).toBe('No pudimos comprobar si tu cuenta ya está vinculada.');
    expect(isLinked.value).toBe(false);

    // Not knowing whether you are linked is a worse reason to refuse than the
    // cost of one redundant token.
    await generate();
    await flushPromises();

    expect(link.value?.deep_link).toBe(DEEP_LINK);
  });

  it('picks up a link the user completed in Telegram when asked to re-check', async () => {
    const [{ isLinked, loadIdentities }] = withSetup(() => useChannelLink());
    await flushPromises();
    expect(isLinked.value).toBe(false);

    // Telegram never calls back into this app, so the screen would keep claiming
    // "not linked" until a reload.
    identitiesMock.mockResolvedValue(linkedTelegram());
    await loadIdentities();

    expect(isLinked.value).toBe(true);
  });

  it('stops the countdown when the view goes away', async () => {
    issueMock.mockResolvedValue(tokenExpiringIn(15));

    const [{ secondsLeft, generate }, app] = withSetup(() => useChannelLink());

    await generate();
    await flushPromises();

    vi.advanceTimersByTime(5_000);
    const frozen = secondsLeft.value;

    app.unmount();
    vi.advanceTimersByTime(5_000);

    expect(secondsLeft.value).toBe(frozen);
  });
});
