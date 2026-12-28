export const STARLINK_VERVE: {
  href: string;
  target: string;
  rel: string;
  merking: string;
  overskrift: string;
  tekst: string;
  knapp: string;
};
type StarlinkRute = { locale?: string; slug?: string[]; kind?: string; landKode?: string | null } | null | undefined;
type StarlinkSide =
  | {
      utenlandsk?: unknown;
      leirer?: unknown[];
      regionKalender?: { kommuner?: unknown[] } | null;
    }
  | null
  | undefined;
export function visStarlinkVerve(rute: StarlinkRute, side?: StarlinkSide): boolean;
export const LANG_SIDE_MIN_TILBUD: number;
export const LANG_KALENDER_MIN_KOMMUNER: number;
export function starlinkVerveAntall(rute: StarlinkRute, side?: StarlinkSide): number;
export type StarlinkPlass = "topp" | "midt" | "bunn";
export function visStarlinkPlass(antall: number, plass: StarlinkPlass): boolean;
