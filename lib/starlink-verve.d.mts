export const STARLINK_VERVE: {
  href: string;
  target: string;
  rel: string;
  merking: string;
  overskrift: string;
  tekst: string;
  knapp: string;
};
export function visStarlinkVerve(
  rute: { locale?: string; slug?: string[]; kind?: string; landKode?: string | null } | null | undefined,
  side?: { utenlandsk?: unknown } | null,
): boolean;
