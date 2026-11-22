import { normalizeForSearch } from "./search";

/**
 * Aisles for the shopping list. The product catalogue has no aisle column yet,
 * so this is a presentation heuristic: keywords over the normalized name,
 * first match wins. It is reversible and lives only in the client; once the
 * catalogue carries a real category, this is replaced (ADR-0048).
 */
export const AISLE_ORDER = [
    "Frutas y verduras",
    "Carnes y pescados",
    "Lácteos y huevos",
    "Panadería",
    "Despensa",
    "Bebidas",
    "Limpieza",
    "Otros"
] as const;

export type Aisle = (typeof AISLE_ORDER)[number];

const RULES: ReadonlyArray<{ aisle: Aisle; keywords: readonly string[] }> = [
    {
        aisle: "Frutas y verduras",
        keywords: [
            "manzana", "platano", "tomate", "cebolla", "papa", "zanahoria", "limon",
            "palta", "lechuga", "fruta", "verdura", "ajo", "pimiento", "zapallo",
            "camote", "choclo", "brocoli", "espinaca", "perejil", "cilantro", "yuca"
        ]
    },
    {
        aisle: "Carnes y pescados",
        keywords: ["pollo", "carne", "res", "cerdo", "pescado", "marisco", "camaron", "pavo"]
    },
    {
        aisle: "Lácteos y huevos",
        keywords: ["leche", "queso", "yogur", "mantequilla", "crema", "huevo"]
    },
    {
        aisle: "Panadería",
        keywords: ["pan", "baguette", "tortilla"]
    },
    {
        aisle: "Bebidas",
        keywords: ["agua", "jugo", "gaseosa", "cafe", "te", "vino", "cerveza"]
    },
    {
        aisle: "Limpieza",
        keywords: ["jabon", "detergente", "limpiador", "lejia", "papel higienico", "basura"]
    },
    {
        aisle: "Despensa",
        keywords: [
            "arroz", "azucar", "sal", "aceite", "fideo", "pasta", "lenteja", "frijol",
            "quinua", "avena", "atun", "harina", "conserva", "salsa", "condimento"
        ]
    }
];

export function aisleFor(productName: string): Aisle {
    const name = normalizeForSearch(productName);
    const words = name.split(/[^a-z0-9]+/);

    for (const rule of RULES) {
        if (rule.keywords.some((keyword) =>
            keyword.includes(" ") ? name.includes(keyword) : words.includes(keyword)
        )) {
            return rule.aisle;
        }
    }

    return "Otros";
}

/** Agrupa cualquier lista con `product_name` en el orden de pasillos de la UI. */
export function groupByAisle<T extends { product_name: string }>(
    lines: T[],
): Array<{ aisle: Aisle; lines: T[] }> {
    const groups = new Map<Aisle, T[]>();

    for (const line of lines) {
        const aisle = aisleFor(line.product_name);
        groups.set(aisle, [...(groups.get(aisle) ?? []), line]);
    }

    return AISLE_ORDER.flatMap((aisle) => {
        const group = groups.get(aisle);

        return group ? [{ aisle, lines: group }] : [];
    });
}
