import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { canShareFile, shareOrDownload } from '@/utils/menuImageShare';

const blob = new Blob(['png'], { type: 'image/png' });

let createObjectURL: ReturnType<typeof vi.fn>;
let revokeObjectURL: ReturnType<typeof vi.fn>;

beforeEach(() => {
    createObjectURL = vi.fn(() => 'blob:menu');
    revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Reflect.deleteProperty(URL, 'createObjectURL');
    Reflect.deleteProperty(URL, 'revokeObjectURL');
});

describe('canShareFile', () => {
    it('is true only when the browser can share files', () => {
        const file = new File(['x'], 'menu.png', { type: 'image/png' });
        vi.stubGlobal('navigator', { share: vi.fn(), canShare: vi.fn(() => true) });

        expect(canShareFile(file)).toBe(true);
    });

    it('is false when canShare is missing', () => {
        const file = new File(['x'], 'menu.png', { type: 'image/png' });
        vi.stubGlobal('navigator', { share: vi.fn() });

        expect(canShareFile(file)).toBe(false);
    });

    it('is false when share is missing', () => {
        const file = new File(['x'], 'menu.png', { type: 'image/png' });
        vi.stubGlobal('navigator', { canShare: vi.fn(() => true) });

        expect(canShareFile(file)).toBe(false);
    });
});

describe('shareOrDownload', () => {
    it('opens the native sheet with the PNG when files can be shared', async () => {
        const share = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('navigator', { share, canShare: vi.fn(() => true) });

        const outcome = await shareOrDownload(blob, 'menu.png');

        expect(outcome).toBe('shared');
        expect(share).toHaveBeenCalledTimes(1);

        const payload = share.mock.calls[0][0] as { title: string; files: File[] };
        expect(payload.title).toBe('Menú semanal');
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toBe('menu.png');
        expect(payload.files[0].type).toBe('image/png');
        expect(createObjectURL).not.toHaveBeenCalled();
    });

    it('downloads the PNG when files cannot be shared', async () => {
        vi.stubGlobal('navigator', { share: vi.fn(), canShare: vi.fn(() => false) });
        const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        const outcome = await shareOrDownload(blob, 'menu.png');

        expect(outcome).toBe('downloaded');
        expect(createObjectURL).toHaveBeenCalledWith(blob);
        expect(click).toHaveBeenCalledTimes(1);
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:menu');
    });

    it('labels a blob without a type as PNG', async () => {
        let shared: ShareData | undefined;
        const canShare = vi.fn((data?: ShareData) => {
            shared = data;
            return false;
        });
        vi.stubGlobal('navigator', { share: vi.fn(), canShare });
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

        await shareOrDownload(new Blob(['x']), 'menu.png');

        expect(shared?.files?.[0].type).toBe('image/png');
    });

    it('treats a user cancel as a normal outcome, not an error', async () => {
        vi.stubGlobal('navigator', {
            share: vi.fn().mockRejectedValue(new DOMException('cancelado', 'AbortError')),
            canShare: vi.fn(() => true)
        });

        await expect(shareOrDownload(blob, 'menu.png')).resolves.toBe('cancelled');
    });

    it('rethrows a real share failure', async () => {
        vi.stubGlobal('navigator', {
            share: vi.fn().mockRejectedValue(new Error('sin red')),
            canShare: vi.fn(() => true)
        });

        await expect(shareOrDownload(blob, 'menu.png')).rejects.toThrow('sin red');
    });
});
