import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareOnWhatsApp } from '@/utils/whatsappShare';

describe('shareOnWhatsApp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('abre WhatsApp con el texto codificado y sin acceso al opener', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const text = 'Menú semanal\nLunes 9\n- Desayuno: pan & huevo';

    shareOnWhatsApp(text);

    expect(open).toHaveBeenCalledWith(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  });
});
