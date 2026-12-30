type Range = { fra: number | null; til: number | null };
export type AvledetAlder = { aldre: Range[]; kilde: string; fodtFra?: number; fodtTil?: number; aar?: number; yngreGratis?: boolean };
type CampAlder = { aldre?: Range[]; aldreFilter?: Range[] };
export function utledAlder(e: { tittel?: string | null; prisNotat?: string | null; notat?: string | null; datoFra?: string | null; sesong?: string }): AvledetAlder | null;
export function avledetAlderTekst(info: AvledetAlder | null, locale: string): string | null;
export function alderStatus(c: CampAlder, alder: string): "treff" | "ukjent" | "nei";
export function tilbudOrd(n: number, locale: string): string;
export function utenAlderTekst(n: number, locale: string): string;
export function alderMerking(locale: string): string;
export function alderHjelp(locale: string): string;
type UkeCamp = { uker: string[]; fjoraarsUker?: number[] | null };
type SokCamp = UkeCamp & CampAlder & { kommuneSlug: string; sesong: string; sesonger: string[] };
export function fasettTekst(f: { kjent: number; ukjent: number }, locale?: string): string;
export function filterUker(c: UkeCamp): number[];
export function passerUke(c: UkeCamp, uke: string | number): boolean;
export function erForventetUke(c: UkeCamp, uke: string | number): boolean;
export function iSesong(c: { sesong: string; sesonger: string[] }, navn: string): boolean;
export function maalForUke(leirer: SokCamp[], kommune: string, uke: string | number, alder: string, sesonger: { href: string; navn: string; antall: number }[]): { href: string | null; sesonger: string[] };
export function passerFilter(c: import("./katalog").CampView & { _gruppe?: string; _apen?: boolean; _typer?: string[] }, f: { kommune: string; uke: string; alder: string; typer: string[]; apen: boolean }, ignorer?: string): boolean;

export type FilterValg = { kommune: string; uke: string; alder: string; typer: string[]; apen: boolean };
export function fjernFiltre(f: FilterValg, nokler: string[]): FilterValg;
export function tomForslag<C extends import("./katalog").CampView & { _gruppe?: string; _apen?: boolean; _typer?: string[] }>(
  leirer: C[],
  f: FilterValg,
  passer?: (c: C, f: FilterValg) => boolean
): { fjernet: string[]; f: FilterValg; kjent: number; ukjent: number; antall: number }[];
