import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import ModalDialog from '@/components/ModalDialog.vue';

/**
 * These tests query by TEXT rather than by ROLE, and that is not a style choice.
 *
 * The modal's root element hardcodes `aria-hidden="true"` (see the accessibility
 * test at the bottom of this file), which removes the whole dialog from the
 * accessibility tree. Role-based queries therefore find nothing at all. Once the
 * attribute is bound to the open state instead of pinned to `true`, these can and
 * should be rewritten as `getByRole('heading' | 'button', ...)`.
 */
const open = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  render(ModalDialog, { props, slots });

const saveButton = () => screen.getByText('Guardar').closest('button') as HTMLButtonElement;
const closeButton = () => screen.getByText('Close modal').closest('button') as HTMLButtonElement;

describe('ModalDialog', () => {
  it('shows the title it was given', () => {
    open({ title: 'Editar categoría' });

    expect(screen.getByText('Editar categoría')).toBeInTheDocument();
  });

  it('falls back to a generic title', () => {
    open();

    expect(screen.getByText('Modal')).toBeInTheDocument();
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

    expect(screen.queryByText('Editar')).toBeNull();
  });

  it('hides the footer when the parent supplies its own actions', () => {
    open({ title: 'Editar', hideFooter: true });

    expect(screen.queryByText('Guardar')).toBeNull();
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

  // CHARACTERISATION OF A DEFECT — not the behaviour we want.
  //
  // `aria-hidden="true"` is hardcoded on the modal root, so assistive technology
  // is told the entire dialog does not exist: title, fields and save button
  // included. The attribute belongs to a closed modal, not an open one.
  //
  // When this is fixed, THIS TEST SHOULD FAIL. Delete it then, and switch the
  // queries above to role-based ones.
  it('is currently hidden from assistive technology', () => {
    const { container } = open({ title: 'Editar' });

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('heading', { name: 'Editar' })).toBeNull();
  });
});
