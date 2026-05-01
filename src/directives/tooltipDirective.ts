import { type Directive, type DirectiveBinding } from "vue";

interface TooltipElement extends HTMLElement {
  _tooltip?: HTMLDivElement;
  _showTooltip?: () => void;
  _hideTooltip?: () => void;
  _tooltipVisible?: boolean;
}

const tooltipDirective: Directive<TooltipElement, string> = {
  beforeMount(el, binding: DirectiveBinding<string>) {
    // Crear el elemento tooltip
    const tooltip = document.createElement("div");
    tooltip.textContent = binding.value;
    
    // Estilos base (Premium & Modern)
    Object.assign(tooltip.style, {
      position: "absolute",
      backgroundColor: "#1e293b", // Slate 800
      color: "#f8fafc", // Slate 50
      padding: "6px 12px",
      borderRadius: "8px",
      fontSize: "12px",
      fontWeight: "500",
      visibility: "hidden", // CORRECCIÓN: Inicialmente oculto para evitar que se pegue
      opacity: "0",
      zIndex: "9999",
      whiteSpace: "nowrap",
      pointerEvents: "none",
      transition: "opacity 0.2s ease, transform 0.2s ease",
      transform: "translateY(4px)",
      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)",
      border: "1px solid rgba(255, 255, 255, 0.1)",
    });

    // Asignar el tooltip al elemento
    el._tooltip = tooltip;
    el._tooltipVisible = false;

    document.body.appendChild(tooltip);

    // Función para mostrar el tooltip
    const showTooltip = () => {
      if (!binding.value || !el._tooltip) return;

      el._tooltip.style.visibility = "visible";
      const rect = el.getBoundingClientRect();
      
      // Calcular posición absoluta
      const absoluteTop = rect.top + window.scrollY;
      const absoluteLeft = rect.left + window.scrollX;
      
      // Ajustar posición (centrado arriba)
      const top = absoluteTop - el._tooltip.offsetHeight - 8;
      const left = absoluteLeft + (rect.width - el._tooltip.offsetWidth) / 2;
      
      el._tooltip.style.top = `${top}px`;
      el._tooltip.style.left = `${left}px`;
      el._tooltip.style.opacity = "1";
      el._tooltip.style.transform = "translateY(0)";
      el._tooltipVisible = true;
    };

    // Función para ocultar el tooltip
    const hideTooltip = () => {
      if (el._tooltip && el._tooltipVisible) {
        el._tooltip.style.opacity = "0";
        el._tooltip.style.transform = "translateY(4px)";
        
        // Usar transitionend o timeout para ocultar completamente tras la animación
        const onTransitionEnd = () => {
          if (el._tooltip && !el._tooltipVisible) {
            el._tooltip.style.visibility = "hidden";
          }
          el._tooltip?.removeEventListener("transitionend", onTransitionEnd);
        };
        el._tooltip.addEventListener("transitionend", onTransitionEnd);
        
        el._tooltipVisible = false;
      }
    };

    // Guardar las funciones en el elemento para limpieza
    el._showTooltip = showTooltip;
    el._hideTooltip = hideTooltip;

    // Añadir los eventos al elemento
    el.addEventListener("mouseenter", showTooltip);
    el.addEventListener("mouseleave", hideTooltip);
  },
  updated(el, binding: DirectiveBinding<string>) {
    // Actualizar el contenido del tooltip si cambia el valor
    if (el._tooltip) {
      el._tooltip.textContent = binding.value;
      
      // Si el valor es vacío, ocultar si estaba visible
      if (!binding.value && el._tooltipVisible) {
        el._hideTooltip?.();
      } else if (el._tooltipVisible) {
        // Si cambia el texto mientras es visible, recalcular posición
        el._showTooltip?.();
      }
    }
  },
  unmounted(el) {
    // Limpiar los eventos y eliminar el tooltip del DOM
    if (el._showTooltip) el.removeEventListener("mouseenter", el._showTooltip);
    if (el._hideTooltip) el.removeEventListener("mouseleave", el._hideTooltip);
    if (el._tooltip) {
      if (document.body.contains(el._tooltip)) {
        document.body.removeChild(el._tooltip);
      }
      delete el._tooltip;
    }
  },
};

export default tooltipDirective;
