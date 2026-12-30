
export const FILTER_TYPER: Record<string, { nb: string; sv: string; en: string; farge: string }>;
export function normaliserType(type: string): string;
export function normaliserTyper(typer: string[]): string[];
export function typeNavnFilter(nokkel: string, locale?: string): string;
export function filterTyper(c: { typeSlug: string; tittel?: string; tilbyder?: string }): string[];
