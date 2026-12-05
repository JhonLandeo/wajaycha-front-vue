import { normalizeForSearch } from "./search";

/**
 * Estantes de la despensa.
 *
 * El catálogo de productos todavía no tiene una categoría propia, así que esto
 * es una heurística de presentación por palabras clave, igual que los pasillos
 * de la compra (ADR-0048). Vive solo en el cliente y se reemplaza el día que el
 * producto traiga su categoría.
 *
 * La despensa separa frutas de verduras a propósito: se guardan y se usan
 * distinto, y la metáfora es una estantería de cocina, no un pasillo de súper.
 */
export const PANTRY_SHELF_ORDER = [
    "Frutas",
    "Verduras",
    "Carnes y pescados",
    "Lácteos y huevos",
    "Granos y menestras",
    "Panadería",
    "Despensa",
    "Bebidas",
    "Limpieza",
    "Otros"
] as const;

export type PantryShelf = (typeof PANTRY_SHELF_ORDER)[number];

const RULES: ReadonlyArray<{ shelf: PantryShelf; keywords: readonly string[] }> = [
    {
        shelf: "Frutas",
        keywords: [
            "manzana", "platano", "naranja", "mango", "pina", "palta", "limon",
            "fruta", "frutilla", "fresa", "uva", "sandia", "melocoton", "durazno",
            "granadilla", "papaya", "arandano"
        ]
    },
    {
        shelf: "Verduras",
        keywords: [
            "tomate", "cebolla", "papa", "camote", "yuca", "zanahoria", "choclo",
            "apio", "culantro", "perejil", "espinaca", "brocoli", "coliflor",
            "zapallito", "calabacin", "berenjena", "vainita", "pimiento", "col",
            "lechuga", "ajo", "jengibre", "rocoto", "aji", "huacatay",
            "hierbabuena", "verdura"
        ]
    },
    {
        shelf: "Carnes y pescados",
        keywords: [
            "pollo", "gallina", "carne", "res", "cerdo", "pescado", "marisco",
            "camaron", "atun", "mondongo", "corazon", "pavo", "jamon", "embutido"
        ]
    },
    {
        shelf: "Lácteos y huevos",
        keywords: ["leche", "queso", "yogur", "mantequilla", "crema", "huevo"]
    },
    {
        shelf: "Granos y menestras",
        keywords: [
            "arroz", "quinua", "avena", "lenteja", "frejol", "frijol", "garbanzo",
            "arveja", "harina", "fideo", "pasta", "semilla", "soya"
        ]
    },
    {
        shelf: "Panadería",
        keywords: ["pan", "baguette", "tortilla"]
    },
    {
        shelf: "Despensa",
        keywords: [
            "aceite", "sal", "azucar", "sillao", "oregano", "mostaza", "miel",
            "condimento", "salsa", "conserva", "vinagre"
        ]
    },
    {
        shelf: "Bebidas",
        keywords: ["agua", "jugo", "gaseosa", "cafe", "te", "vino", "cerveza"]
    },
    {
        shelf: "Limpieza",
        keywords: [
            "jabon", "detergente", "limpiador", "lejia", "papel higienico",
            "basura", "escoba", "trapeador"
        ]
    }
];

/**
 * Compara contra la palabra y sus plurales simples del español: `huevo` cubre
 * `huevos`, `limón` cubre `limones` y `pan` cubre `panes`. Sin esto, productos
 * como "Lentejas" o "Siete semillas" caían en "Otros".
 */
function matchesKeyword(name: string, words: string[], keyword: string): boolean {
    if (keyword.includes(" ")) {
        return name.includes(keyword);
    }

    return words.includes(keyword)
        || words.includes(`${keyword}s`)
        || words.includes(`${keyword}es`);
}

export function shelfFor(productName: string): PantryShelf {
    const name = normalizeForSearch(productName);
    const words = name.split(/[^a-z0-9]+/);

    for (const rule of RULES) {
        if (rule.keywords.some((keyword) => matchesKeyword(name, words, keyword))) {
            return rule.shelf;
        }
    }

    return "Otros";
}

/** Agrupa por estante, en el orden de la estantería y sin estantes vacíos. */
export function groupPantryItems<T>(
    items: T[],
    nameOf: (item: T) => string
): Array<{ shelf: PantryShelf; items: T[] }> {
    const groups = new Map<PantryShelf, T[]>();

    for (const item of items) {
        const shelf = shelfFor(nameOf(item));
        groups.set(shelf, [...(groups.get(shelf) ?? []), item]);
    }

    return PANTRY_SHELF_ORDER.flatMap((shelf) => {
        const group = groups.get(shelf);

        return group ? [{ shelf, items: group }] : [];
    });
}
