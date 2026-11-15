/**
 * Comparte la imagen del menú con la hoja nativa, o la descarga si el
 * navegador no admite archivos.
 *
 * No hay envío desde el backend: `navigator.share` abre WhatsApp (o la app que
 * el usuario elija) y él decide el contacto. En escritorio, donde el soporte de
 * archivos es irregular, se descarga y se adjunta a mano.
 */

export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled';

interface ShareCapableNavigator {
    share?: (data: ShareData) => Promise<void>;
    canShare?: (data?: ShareData) => boolean;
}

export function canShareFile(file: File): boolean {
    const candidate = navigator as unknown as ShareCapableNavigator;

    return typeof candidate.share === 'function'
        && typeof candidate.canShare === 'function'
        && candidate.canShare({ files: [file] });
}

export async function shareOrDownload(
    blob: Blob,
    filename: string,
    title = 'Menú semanal'
): Promise<ShareOutcome> {
    const file = new File([blob], filename, { type: blob.type !== '' ? blob.type : 'image/png' });

    if (canShareFile(file)) {
        try {
            await (navigator as unknown as ShareCapableNavigator).share?.({ files: [file], title });
            return 'shared';
        } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') {
                return 'cancelled';
            }

            throw error;
        }
    }

    downloadBlob(blob, filename);

    return 'downloaded';
}

export function downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';

    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
}
