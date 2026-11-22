import { groupByAisle } from "./aisles";
import { formatMoney, formatQuantity } from "./shoppingFormat";
import type { IPlanLine } from "@/interfaces/IShopping";

export interface ShoppingShareInput {
    lines: IPlanLine[];
    weekLabel: string;
    sourceLabel: string;
    estimateTotal: number | null;
}

/**
 * Texto para compartir la compra con los mismos pasillos que la interfaz.
 * Vive acá y no en la vista para poder probarlo sin montar el componente.
 */
export function buildShoppingShareText(input: ShoppingShareInput): string {
    const out = [`Compra · ${input.weekLabel}`];
    const groups = groupByAisle(input.lines);

    if (groups.length === 0) {
        out.push("No hay compras pendientes.");
    }

    for (const group of groups) {
        out.push("", group.aisle);

        for (const line of group.lines) {
            const cost = line.price?.estimated_cost;
            const mark = line.checked === true ? "[x] " : "[ ] ";

            out.push(
                `${mark}${line.product_name}: ${formatQuantity(line.to_buy_quantity, line.unit)}` +
                (cost != null ? ` · ${formatMoney(cost)}` : "")
            );
        }
    }

    if (input.estimateTotal != null) {
        out.push("", `Total estimado: ${formatMoney(input.estimateTotal)}`);
    }

    out.push("", input.sourceLabel);

    return out.join("\n");
}
