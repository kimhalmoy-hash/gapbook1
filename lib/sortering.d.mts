type Leir = { sesong: string; uke: number | string | null; datoFra?: string | null; datoTil?: string | null; status?: string };
type Kort = { id?: string; tittel?: string; sesong: string; uker: string[]; fjoraarsUker?: number[] | null; datoFra?: string | null; status?: string; sorterUker?: string[] };
export function sorterUkerFor(medlemmer: Leir[]): string[];
export function sorteringsPlass(c: Kort, iDag: string, valgtUke?: string): { gruppe: number; nokkel: string };
export function erBekreftetUke(c: Kort): boolean;
export function sorterEtterUke<T extends Kort>(liste: T[], iDag: string, valgtUke?: string, sprak?: string): T[];
export function ukeGruppe(c: Kort, iDag: string, valgtUke?: string): string;
export function ukeSlutt(nokkel: string): string | null;
