import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseSelect from '@/components/BaseSelect.vue';

const VSelectStub = {
    props: [
        'modelValue', 'options', 'inputId', 'ariaLabel', 'invalid', 'placeholder',
        'clearable', 'disabled', 'taggable', 'reduce', 'filterBy', 'label', 'createOption'
    ],
    emits: ['update:modelValue'],
    template:
        '<div>' +
        '<button type="button" class="pick" aria-label="pick"' +
        ' :data-taggable="String(taggable)"' +
        ' :data-has-create="String(Boolean(createOption))"' +
        ' :data-has-filter="String(Boolean(filterBy))"' +
        ' :data-label="label"' +
        ' @click="$emit(\'update:modelValue\', reduce ? reduce(options[1]) : options[1].value)">' +
        '</button>' +
        '<button type="button" class="tag" @click="$emit(\'update:modelValue\', createOption ? createOption(\'nuevo\').value : \'sin-tag\')">' +
        'tag' +
        '</button>' +
        '</div>'
};

const options = [
    { value: 'kg', label: 'Kilogramo' },
    { value: 'g', label: 'Gramo' }
];

const mount = (props: Record<string, unknown> = {}) =>
    render(BaseSelect, {
        props: { modelValue: 'kg', options, ...props },
        global: { stubs: { 'v-select': VSelectStub } }
    });

const pick = () => screen.getByRole('button', { name: 'pick' });

describe('BaseSelect', () => {
    it('emite el valor elegido con el tipo original de la opción', async () => {
        const { emitted } = mount();

        await userEvent.click(pick());

        expect(emitted()['update:modelValue']).toEqual([['g']]);
    });

    it('marca el toggle como inválido cuando el formulario lo pide', () => {
        mount({ invalid: true });

        expect(document.querySelector('.modern-select--invalid')).not.toBeNull();
    });

    it('deja que el padre transforme el valor con reduce', async () => {
        const { emitted } = mount({ reduce: (option: { label: string }) => option.label });

        await userEvent.click(pick());

        expect(emitted()['update:modelValue']).toEqual([['Gramo']]);
    });

    it('solo entrega createOption cuando es taggable', async () => {
        mount({ taggable: false });
        expect(pick()).toHaveAttribute('data-taggable', 'false');
        expect(pick()).toHaveAttribute('data-has-create', 'false');

        mount({ taggable: true });
        const second = screen.getAllByRole('button', { name: 'pick' })[1];
        expect(second).toHaveAttribute('data-taggable', 'true');
        expect(second).toHaveAttribute('data-has-create', 'true');
    });

    it('convierte el texto nuevo en una opción con valor y etiqueta', async () => {
        const { emitted } = mount({ taggable: true });

        await userEvent.click(screen.getByRole('button', { name: 'tag' }));

        expect(emitted()['update:modelValue']).toEqual([['nuevo']]);
    });

    it('expone la etiqueta y el filtro que recibe', () => {
        const filterBy = () => true;
        mount({ optionLabel: 'name', filterBy });

        expect(pick()).toHaveAttribute('data-label', 'name');
        expect(pick()).toHaveAttribute('data-has-filter', 'true');
    });

    it('puede vaciarse', async () => {
        const { emitted } = mount({ modelValue: null, clearable: true });

        await userEvent.click(pick());

        expect(emitted()['update:modelValue']).toEqual([['g']]);
    });
});
