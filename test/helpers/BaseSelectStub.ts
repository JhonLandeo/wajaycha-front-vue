import { defineComponent, h, type PropType } from 'vue';

interface StubOption {
    value: string | number | null;
    label: string;
}

/**
 * Reemplazo nativo de `BaseSelect` para los tests de formulario.
 *
 * Lo que se prueba en esas pantallas es la validación y el payload, no el
 * dropdown de vue-select. Un `<select>` real mantiene las queries por label y
 * `selectOptions`, y devuelve el valor original de la opción (número o null),
 * no el string del DOM.
 */
export const BaseSelectStub = defineComponent({
    name: 'BaseSelect',
    props: {
        modelValue: { type: [String, Number], default: null },
        options: {
            type: Array as PropType<ReadonlyArray<StubOption>>,
            required: true
        },
        inputId: { type: String, default: undefined },
        disabled: { type: Boolean, default: false }
    },
    emits: ['update:modelValue'],
    setup(props, { emit }) {
        const onchange = (event: Event) => {
            const raw = (event.target as HTMLSelectElement).value;
            const option = props.options.find((item) => String(item.value ?? '') === raw);

            emit('update:modelValue', option ? option.value : raw);
        };

        return () =>
            h(
                'select',
                {
                    id: props.inputId,
                    value: props.modelValue ?? '',
                    disabled: props.disabled,
                    onChange: onchange
                },
                props.options.map((option) =>
                    h(
                        'option',
                        {
                            value: option.value ?? '',
                            selected: option.value === props.modelValue
                        },
                        option.label
                    )
                )
            );
    }
});
