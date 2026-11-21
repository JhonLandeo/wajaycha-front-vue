/** Date helpers for the weekly menu. They never read the clock. */
export function parseIso(value: string): Date {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function isoDate(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function addDays(value: string, days: number): string {
    const date = parseIso(value);
    date.setDate(date.getDate() + days);
    return isoDate(date);
}

export function mondayOf(date: Date): string {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const offset = (copy.getDay() + 6) % 7;
    copy.setDate(copy.getDate() - offset);
    return isoDate(copy);
}
