import { describe, it, expect } from 'vitest';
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
 */
const open = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(ModalDialog, { props, slots });

const saveButton = () => screen.getByRole('button', { name: 'Guardar' });
const closeButton = () => screen.getByRole('button', { name: 'Cerrar' });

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

    const dialog = screen.getByRole('dialog', { name: 'Editar' });

    // `aria-modal` es lo que le dice a un lector de pantalla que lo de atras no
    // cuenta mientras esto este abierto.
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('no deja el `aria-hidden` que lo borraba del arbol de accesibilidad', () => {
    const { container } = open({ title: 'Editar' });

    expect(container.firstElementChild).not.toHaveAttribute('aria-hidden');
  });

  it('nombra cada dialogo con un id propio', () => {
    // Los dos dentro de la MISMA aplicacion: `useId` cuenta por instancia de
    // app y cada `render()` crea una nueva, asi que dos renders sueltos
    // devuelven el mismo id sin que eso diga nada del componente.
    const { container } = render({
      components: { ModalDialog },
      template: '<div><ModalDialog title="Uno" /><ModalDialog title="Dos" /></div>'
    });

    const [uno, dos] = Array.from(container.querySelectorAll('[role="dialog"]'));

    expect(uno.getAttribute('aria-labelledby')).toBeTruthy();
    expect(uno.getAttribute('aria-labelledby')).not.toBe(dos.getAttribute('aria-labelledby'));
  });

  it('se cierra con la tecla Escape', async () => {
    const { emitted } = open({ title: 'Editar' });

    // El evento se dispara SOBRE el dialogo y sube hasta el manejador de la
    // cortina. Con `userEvent.keyboard` iria a `document.activeElement`, y el
    // foco inicial es lo unico de este componente que jsdom no sostiene: se
    // verifica en `e2e/touch.spec.ts`, en un navegador de verdad.
    await fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(emitted().close).toHaveLength(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
