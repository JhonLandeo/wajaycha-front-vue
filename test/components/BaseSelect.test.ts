import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import BaseSelect from '@/components/BaseSelect.vue';

const VSelectStub = {
    props: ['modelValue', 'options', 'inputId', 'ariaLabel', 'invalid', 'placeholder', 'clearable', 'disabled'],
    emits: ['update:modelValue'],
    template:
        '<button type="button" :data-invalid="String(invalid)" @click="$emit(\'update:modelValue\', options[1].value)">' +
        '{{ modelValue }}' +
        '</button>'
};

describe('BaseSelect', () => {
    it('emite el valor elegido con el tipo original de la opción', async () => {
        const { emitted } = render(BaseSelect, {
            props: {
                modelValue: 'kg',
                options: [
                    { value: 'kg', label: 'Kilogramo' },
                    { value: 'g', label: 'Gramo' }
                ]
            },
            global: { stubs: { 'v-select': VSelectStub } }
        });

        await userEvent.click(screen.getByRole('button'));

        expect(emitted()['update:modelValue']).toEqual([['g']]);
    });

    it('marca el toggle como inválido cuando el formulario lo pide', () => {
        render(BaseSelect, {
            props: {
                modelValue: 'kg',
                options: [{ value: 'kg', label: 'Kilogramo' }],
                invalid: true
            },
            global: { stubs: { 'v-select': VSelectStub } }
        });

        expect(screen.getByRole('button')).toHaveClass('modern-select--invalid');
    });
});
