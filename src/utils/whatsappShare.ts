/**
 * Abre WhatsApp con el texto ya cargado.
 *
 * Es un intent de compartir, no un envío desde el backend: el usuario elige el
 * contacto o grupo y confirma. Así funciona sin depender de la API oficial de
 * Meta, que hoy está bloqueada para este producto.
 */
export function shareOnWhatsApp(text: string): void {
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}
