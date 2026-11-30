/**
 * Crawling samles på norsk (nb).
 *
 * En sv- eller en-side er indekserbar bare når:
 *  1) den er en toppnivå-hub (forside, sesonghub, skolerutahub, typehub
 *     eller arrangørsiden) og ellers består den vanlige terskelen, eller
 *  2) stien står i UNIK_TEKST — sider med unik redaksjonell tekst, merket
 *     for hånd. Oversatte maler skal ikke føyes til automatisk.
 *
 * By-, fylke-, uke-, typekommune- og leirsider er ikke hubber.
 * Personvern på sv/en er ikke temahub, og får derfor noindex inntil stien
 * ev. merkes i UNIK_TEKST. nb-sider og globale landssider (gb, de, …)
 * påvirkes ikke av denne regelen.
 */

/** Stier med unik tekst, f.eks. "/sv/sommerleir/oslo/". Tom til noen merkes. */
export const UNIK_TEKST = new Set([]);

const HUB_KIND = new Set(["hjem", "sesong", "skolerutaHub", "fremhevet", "type"]);

export function erToppNivaHub(rute) {
  return HUB_KIND.has(rute?.kind);
}

export function harUnikTekst(rute, sti) {
  if (rute?.unikTekst === true) return true;
  return typeof sti === "string" && UNIK_TEKST.has(sti);
}

/** False bare for sv/en som verken er hub eller merket med unik tekst. */
export function svEnKanIndekseres(rute, sti) {
  if (rute?.locale !== "sv" && rute?.locale !== "en") return true;
  if (rute?.kind === "global") return true;
  return erToppNivaHub(rute) || harUnikTekst(rute, sti);
}
