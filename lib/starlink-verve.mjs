/**
 * Starlink-verveboks. Vises bare på norskspråklige sider om Norge (locale «nb»), aldri på
 * /sv/, /en/ eller de utenlandske landseksjonene (/se/, /de/, /at/, /gb/, /ie/).
 * Ren tekstboks med lenke. Ingen Starlink- eller SpaceX-logo eller merkevaregrafikk.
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
