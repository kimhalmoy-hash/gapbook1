/**
 * Starlink-verveboks. Vises bare på norskspråklige sider om Norge (locale «nb»), aldri på
 * /sv/, /en/ eller de utenlandske landseksjonene (/se/, /de/, /at/, /gb/, /ie/).
 * Ren tekstboks med lenke. Ingen Starlink- eller SpaceX-logo eller merkevaregrafikk.
 *
 * Plassering (fra 28.12.2026): første boks høyt oppe, rett etter hero/intro (aldri over H1 eller navigasjon).
 * Lange sider får 2–3 bokser fordelt nedover, korte sider 1. Aldri mer enn 3 per side.
 */
export const STARLINK_VERVE = {
  href: "https://starlink.com/?referral=RC-DF-18249379-63245-9",
  target: "_blank",
  rel: "sponsored nofollow noopener",
  merking: "Annonse · vervelenke",
  overskrift: "Få 470 kr i kontanter eller abonnementskreditt hos Starlink",
  tekst:
    "Raskt og pålitelig internett hjemme og på farten. Bestiller du som ny privatkunde i Norge via denne vervelenken på starlink.com, får både du og vi 470 kr i kontanter eller abonnementskreditt. Vilkår gjelder.",
  knapp: "Se Starlink-tilbudet →",
};

const IKKE_NORSKE_PREFIKS = new Set(["sv", "en", "se", "de", "at", "gb", "ie"]);

export function visStarlinkVerve(rute, side) {
  if (!rute || rute.locale !== "nb") return false;
  if (side && side.utenlandsk) return false;
  const forste = Array.isArray(rute.slug) ? rute.slug[0] : undefined;
  if (forste && IKKE_NORSKE_PREFIKS.has(forste)) return false;
  if (rute.kind === "global" && rute.landKode && rute.landKode !== "NO") return false;
  return true;
}

/** Liste-/hubsider med minst så mange tilbud regnes som lange (3 bokser). */
export const LANG_SIDE_MIN_TILBUD = 12;
/** Regionskalender (/no/{region}/school-holidays/) med minst så mange kommuner regnes som lang (3 bokser). */
export const LANG_KALENDER_MIN_KOMMUNER = 8;

/**
 * Antall Starlink-bokser på en side: 0 (ikke norsk side), 1 (kort side), 2 eller 3 (lang side).
 * - leir (enkeltside) og arrangør (/arrangor/): 1
 * - forside, /kommuner/ og personvern: 3
 * - regionskalender (/no/...): 3 ved minst 8 kommuner, ellers 2
 * - lister/huber (sesong, uke, fylke, kommune, type, skoleruta): 3 ved minst 12 tilbud, ellers 2 ved minst 1 tilbud,
 *   ellers 1 (rene kalendersider uten tilbud er korte)
 */
export function starlinkVerveAntall(rute, side) {
  if (!visStarlinkVerve(rute, side)) return 0;
  const kind = rute.kind;
  if (kind === "leir" || kind === "fremhevet") return 1;
  if (kind === "hjem" || kind === "kommuner" || kind === "personvern") return 3;
  if (kind === "global") {
    const kommuner = side?.regionKalender?.kommuner?.length || 0;
    return kommuner >= LANG_KALENDER_MIN_KOMMUNER ? 3 : 2;
  }
  const tilbud = side?.leirer?.length || 0;
  if (tilbud >= LANG_SIDE_MIN_TILBUD) return 3;
  if (tilbud >= 1) return 2;
  return 1;
}

/** Om en bestemt boks («topp», «midt» eller «bunn») skal tegnes når siden har `antall` bokser. */
export function visStarlinkPlass(antall, plass) {
  if (plass === "topp") return antall >= 1;
  if (plass === "bunn") return antall >= 2;
  if (plass === "midt") return antall >= 3;
  return false;
}
