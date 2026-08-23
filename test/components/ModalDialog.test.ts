import { describe, it, expect, vi, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import ModalDialog from '@/components/ModalDialog.vue';

/**
 * These queries are role-based, and that is the point.
 *
 * They could not be, until now. The modal root hardcoded `aria-hidden="true"`
 * — Flowbite markup whose JavaScript toggles that attribute, kept here where
 * `v-if` already handles visibility, so it never came off. The whole dialog was
 * removed from the accessibility tree in the six screens that mount this
 * component, and every role query found nothing.
 *
 * A previous pass characterised that defect in a test and left instructions to
 * delete it once fixed. It is fixed; the test is gone and the queries below
 * were rewritten as it asked.
 *
 * El componente usa `teleport`, así que su marcado NO cuelga del `container`
 * que devuelve `render`: vive al final de `document.body`. Todo lo que
 * inspeccione el DOM tiene que buscar ahí — por eso las consultas van por
 * `screen` y no por `container`.
 */
const open = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(ModalDialog, { props, slots });

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const closeButton = () => screen.getByRole('button', { name: 'Cerrar' });
const dialog = () => screen.getByRole('dialog');
/** La cortina: el elemento que escucha el teclado y el toque fuera del diálogo. */
const backdrop = () => dialog().parentElement as HTMLElement;

afterEach(() => {
  vi.restoreAllMocks();
  document.body.style.overflow = '';
});

describe('ModalDialog', () => {
  it('shows the title it was given', () => {
    open({ title: 'Editar categoría' });

    expect(screen.getByRole('heading', { name: 'Editar categoría' })).toBeInTheDocument();
  });

  it('falls back to a generic title', () => {
    open();

    expect(screen.getByRole('heading', { name: 'Modal' })).toBeInTheDocument();
  });

  it('renders its body slot', () => {
    open({ title: 'Editar' }, { body: '<label>Nombre</label>' });

    expect(screen.getByText('Nombre')).toBeInTheDocument();
  });

  it('offers a save action by default', () => {
    open({ title: 'Editar' });

    expect(saveButton()).toBeInTheDocument();
  });

  it('asks the parent to save when the save button is pressed', async () => {
    const { emitted } = open({ title: 'Editar' });

    await userEvent.click(saveButton());

    expect(emitted().ok).toHaveLength(1);
  });

  it('does not submit the form natively when saving', async () => {
    // The save button sits inside a <form>; without `.prevent` the click would
    // reload the page and the emitted event would never be handled.
    const { emitted } = open({ title: 'Editar' });

    await userEvent.click(saveButton());

    expect(emitted().ok).toHaveLength(1);
    expect(emitted().close).toBeUndefined();
  });

  it('guarda cuando el teclado del móvil envía el formulario', async () => {
    // La tecla de acción del teclado virtual («Ir», «Listo») envía el
    // formulario sin pasar por el botón. Antes eso recargaba la aplicación.
    const { emitted } = open({ title: 'Editar' }, { body: '<input name="monto" />' });

    await fireEvent.submit(dialog().querySelector('form') as HTMLFormElement);

    expect(emitted().ok).toHaveLength(1);
  });

  it('tells the parent it was dismissed', async () => {
    const { emitted } = open({ title: 'Editar' });

    await userEvent.click(closeButton());

    expect(emitted().close).toHaveLength(1);
  });

  it('disappears once dismissed', async () => {
    open({ title: 'Editar' });

    await userEvent.click(closeButton());

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hides the footer when the parent supplies its own actions', () => {
    open({ title: 'Editar', hideFooter: true });

    expect(screen.queryByRole('button', { name: 'Guardar' })).toBeNull();
  });

  it('blocks a second save while the first one is still running', () => {
    open({ title: 'Editar', loading: true });

    expect(saveButton()).toBeDisabled();
  });

  it('tells the user why the form is unusable while loading', () => {
    open({ title: 'Editar', loading: true });

    expect(screen.getByText('Cargando datos...')).toBeInTheDocument();
  });

  it('shows no loading overlay when idle', () => {
    open({ title: 'Editar' });

    expect(screen.queryByText('Cargando datos...')).toBeNull();
  });

  it('announces itself as a dialog, named by its own title', () => {
    open({ title: 'Editar' });

    const node = screen.getByRole('dialog', { name: 'Editar' });

    // `aria-modal` es lo que le dice a un lector de pantalla que lo de atras no
    // cuenta mientras esto este abierto.
    expect(node).toHaveAttribute('aria-modal', 'true');
  });

  it('no deja el `aria-hidden` que lo borraba del arbol de accesibilidad', () => {
    open({ title: 'Editar' });

    expect(backdrop()).not.toHaveAttribute('aria-hidden');
  });

  it('nombra cada dialogo con un id propio', () => {
    // Los dos dentro de la MISMA aplicacion: `useId` cuenta por instancia de
    // app y cada `render()` crea una nueva, asi que dos renders sueltos
    // devuelven el mismo id sin que eso diga nada del componente.
    render({
      components: { ModalDialog },
      template: '<div><ModalDialog title="Uno" /><ModalDialog title="Dos" /></div>'
    });

    const [uno, dos] = screen.getAllByRole('dialog');

    expect(uno.getAttribute('aria-labelledby')).toBeTruthy();
    expect(uno.getAttribute('aria-labelledby')).not.toBe(dos.getAttribute('aria-labelledby'));
  });

  it('se cierra con la tecla Escape', async () => {
    const { emitted } = open({ title: 'Editar' });

    // El evento se dispara SOBRE el dialogo y sube hasta el manejador de la
    // cortina.
    await fireEvent.keyDown(dialog(), { key: 'Escape' });

    expect(emitted().close).toHaveLength(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  describe('salidas táctiles', () => {
    it('se cierra al tocar la cortina', async () => {
      const { emitted } = open({ title: 'Editar' });

      await fireEvent.click(backdrop());

      expect(emitted().close).toHaveLength(1);
    });

    it('no se cierra al tocar dentro del diálogo', async () => {
      const { emitted } = open({ title: 'Editar' });

      // Sin `.self` esto cerraría el formulario a mitad de llenarlo: el clic
      // sube desde adentro hasta la cortina.
      await fireEvent.click(dialog());

      expect(emitted().close).toBeUndefined();
    });

    it('se cierra con el botón «atrás» del sistema', async () => {
      // Android «atrás» y el gesto de borde de iOS son el mismo `popstate`.
      const { emitted } = open({ title: 'Editar' });

      await fireEvent.popState(window);

      expect(emitted().close).toHaveLength(1);
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('no avisa dos veces cuando el `popstate` llega después de cerrarse', async () => {
      // `history.back()` dispara `popstate` de forma asíncrona: para entonces
      // el modal ya se cerró por el botón. Sin la guarda, la vista recibiría
      // dos `close` y bajaría un `v-if` que ya estaba abajo.
      const { emitted } = open({ title: 'Editar' });

      await userEvent.click(closeButton());
      await fireEvent.popState(window);

      expect(emitted().close).toHaveLength(1);
    });

    it('reserva una entrada de historial mientras está abierto', () => {
      const push = vi.spyOn(window.history, 'pushState');

      open({ title: 'Editar' });

      expect(push).toHaveBeenCalledTimes(1);
    });

    it('devuelve su entrada de historial al cerrarse', async () => {
      const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
      open({ title: 'Editar' });

      await userEvent.click(closeButton());

      expect(back).toHaveBeenCalledTimes(1);
    });

    it('no vuelve a tocar el historial cuando el cierre vino del propio «atrás»', async () => {
      // La entrada ya la consumió el navegador; un `back()` extra sacaría al
      // usuario de la pantalla.
      const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
      open({ title: 'Editar' });

      await fireEvent.popState(window);

      expect(back).not.toHaveBeenCalled();
    });

    it('devuelve la entrada aunque la vista lo desmonte sin cerrarlo', () => {
      // Al guardar, la vista baja su `v-if` y el modal nunca pasa por
      // `closeModal`. Sin esto la entrada se acumula y el próximo «atrás» del
      // usuario no hace nada visible.
      const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
      const { unmount } = open({ title: 'Editar' });

      unmount();

      expect(back).toHaveBeenCalledTimes(1);
    });

    it('deja de escuchar el historial una vez desmontado', async () => {
      const { unmount, emitted } = open({ title: 'Editar' });

      unmount();
      await fireEvent.popState(window);

      expect(emitted().close).toBeUndefined();
    });
  });

  describe('scroll del fondo', () => {
    it('congela la página de atrás mientras está abierto', () => {
      open({ title: 'Editar' });

      expect(document.body.style.overflow).toBe('hidden');
    });

    it('la devuelve al cerrarse', async () => {
      open({ title: 'Editar' });

      await userEvent.click(closeButton());

      expect(document.body.style.overflow).toBe('');
    });

    it('la devuelve también al desmontarse', () => {
      const { unmount } = open({ title: 'Editar' });

      unmount();

      expect(document.body.style.overflow).toBe('');
    });
  });

  describe('foco', () => {
    it('mete el foco en el diálogo al abrirlo', () => {
      open({ title: 'Editar' });

      expect(document.activeElement).toBe(dialog());
    });

    it('se lo devuelve a quien lo abrió', async () => {
      const opener = document.createElement('button');
      document.body.appendChild(opener);
      opener.focus();

      open({ title: 'Editar' });
      await userEvent.click(closeButton());

      expect(document.activeElement).toBe(opener);
      opener.remove();
    });

    it('lleva el tabulador del último elemento al primero', async () => {
      open({ title: 'Editar' });
      saveButton().focus();

      await fireEvent.keyDown(saveButton(), { key: 'Tab' });

      expect(document.activeElement).toBe(closeButton());
    });

    it('lleva shift+tab del primer elemento al último', async () => {
      open({ title: 'Editar' });
      closeButton().focus();

      await fireEvent.keyDown(closeButton(), { key: 'Tab', shiftKey: true });

      expect(document.activeElement).toBe(saveButton());
    });

    it('lleva shift+tab desde el propio diálogo al último elemento', async () => {
      // Es la primera pulsación después de abrir: el foco está en el
      // contenedor, no en un control.
      open({ title: 'Editar' });

      await fireEvent.keyDown(dialog(), { key: 'Tab', shiftKey: true });

      expect(document.activeElement).toBe(saveButton());
    });

    it('deja pasar el tabulador entre elementos intermedios', async () => {
      open({ title: 'Editar' }, { body: '<input aria-label="Monto" />' });
      const monto = screen.getByLabelText('Monto');
      monto.focus();

      await fireEvent.keyDown(monto, { key: 'Tab' });

      // Ni primero ni último: el navegador mueve el foco por su cuenta.
      expect(document.activeElement).toBe(monto);
    });

    it('ignora las teclas que no son Escape ni Tab', async () => {
      const { emitted } = open({ title: 'Editar' });
      closeButton().focus();

      await fireEvent.keyDown(closeButton(), { key: 'a' });

      expect(emitted().close).toBeUndefined();
      expect(document.activeElement).toBe(closeButton());
    });

    it('no explota si el diálogo se queda sin nada enfocable', async () => {
      open({ title: 'Editar' });
      const node = dialog();
      node.replaceChildren();

      await fireEvent.keyDown(node, { key: 'Tab' });

      expect(screen.queryByRole('dialog')).toBe(node);
    });
  });

  describe('ancho según la prop `size`', () => {
    it.each([
      ['sm', 'max-w-screen-sm'],
      ['md', 'max-w-screen-md'],
      ['lg', 'max-w-screen-lg'],
      ['xl', 'max-w-screen-xl'],
      ['xlg', 'max-w-screen-2xl']
    ])('traduce `%s` a `%s`', (size, expected) => {
      open({ title: 'Editar', size });

      expect(dialog()).toHaveClass(expected);
    });

    it('cae en un ancho por defecto ante un tamaño desconocido', () => {
      open({ title: 'Editar', size: 'gigante' });

      expect(dialog()).toHaveClass('max-w-2xl');
    });

    it('ocupa la pantalla completa en móvil y vuelve a ser tarjeta desde `sm`', () => {
      open({ title: 'Editar' });

      // El contrato visual del paso: sin esto el formulario queda aplastado
      // entre la cortina y el teclado virtual.
      expect(dialog()).toHaveClass('h-[100dvh]', 'sm:h-auto', 'sm:rounded-2xl');
    });
  });
});
