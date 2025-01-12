import { type Directive, type DirectiveBinding } from 'vue';

interface TooltipElement extends HTMLElement {
    _tooltip?: HTMLDivElement;
    _showTooltip?: () => void;
    _hideTooltip?: () => void;
    _tooltipVisible?: boolean;
}

const tooltipDirective: Directive<TooltipElement, string> = {
    beforeMount(el, binding: DirectiveBinding<string>) {
        // Crear el elemento tooltip
        const tooltip = document.createElement('div');
        tooltip.textContent = binding.value;
        tooltip.style.position = 'absolute';
        tooltip.style.backgroundColor = '#555';
        tooltip.style.color = 'white';
        tooltip.style.padding = '5px';
        tooltip.style.borderRadius = '3px';
        tooltip.style.fontSize = '12px';
        tooltip.style.visibility = 'hidden';
        tooltip.style.zIndex = '1000';
        tooltip.style.whiteSpace = 'nowrap';
        // tooltip.style.opacity = '0';

        // Asignar el tooltip al elemento
        el._tooltip = tooltip;
        el._tooltipVisible = false;

        document.body.appendChild(tooltip);

        // Función para mostrar el tooltip
        const showTooltip = () => {
            if (el._tooltip && !el._tooltipVisible) {
                el._tooltip.style.visibility = 'visible';
                const rect = el.getBoundingClientRect();
                el._tooltip.style.top = `${rect.top - el._tooltip.offsetHeight - 5}px`;
                el._tooltip.style.left = `${rect.left + (rect.width - el._tooltip.offsetWidth) / 2}px`;
                el._tooltipVisible = true;
            }
        };

        // Función para ocultar el tooltip
        const hideTooltip = () => {
            if (el._tooltip && el._tooltipVisible) {
                el._tooltip.style.visibility = 'hidden';
                el._tooltipVisible = false;
            }
        };

        // Guardar las funciones en el elemento
        el._showTooltip = showTooltip;
        el._hideTooltip = hideTooltip;

        // Añadir los eventos al elemento
        el.addEventListener('mouseenter', showTooltip);
        el.addEventListener('mouseleave', hideTooltip);
    },
    updated(el, binding: DirectiveBinding<string>) {
        // Actualizar el contenido del tooltip si cambia el valor
        if (el._tooltip) {
            el._tooltip.textContent = binding.value;
        }
    },
    unmounted(el) {
        // Limpiar los eventos y eliminar el tooltip del DOM
        if (el._showTooltip) el.removeEventListener('mouseenter', el._showTooltip);
        if (el._hideTooltip) el.removeEventListener('mouseleave', el._hideTooltip);
        if (el._tooltip) {
            document.body.removeChild(el._tooltip);
        }
    },
};

export default tooltipDirective;
