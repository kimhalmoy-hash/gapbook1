// Annonser og AdSense-bryter. Alt som har med annonser å gjøre styres herfra.
//
// BRYTEREN: ADSENSE_AKTIV under. Standard er false (AV).
//   AV: ingen annonseplasser, ingen AdSense-tag, ingen annonseforespørsler, og heller
//       ingen Consent Mode-kode, ingen footerlenke for samtykke og ingen utgiver-ID i HTML eller JS.
//       Bare personvernsidene (ren tekst) og ads.txt er med.
//   PÅ: se docs/annonser.md. AdSense-taggen er eneste lastepunkt og leverer også samtykkemeldingen (publisert i AdSense).
// For lokal forhåndsvisning kan byggingen overstyres med WEEKSLOT_ADSENSE=on (eller off).

export const ADSENSE_AKTIV = true;

/** Utgiver-ID (HENDT AS-kontoen). Samme ID som i public/ads.txt. */
export const UTGIVER_ID = "pub-5902367729233688";

/**
 * Annonseenhet-ID-er (data-ad-slot) fra AdSense, ett per format: H = «WeekSlot H - Horisontal», R = «WeekSlot R - Rektangel».
 * Tom ID: plassen tegnes med reservert høyde, men det sendes ingen forespørsel.
 */
export const ENHET_IDER = { H: "1884366532", R: "5245705669" };

export function adsenseAktiv(env = process.env) {
  const v = String(env.WEEKSLOT_ADSENSE ?? "").toLowerCase();
  if (v === "on") return true;
  if (v === "off") return false;
  return ADSENSE_AKTIV === true;
}

/**
 * Tekster som bare brukes med bryteren PÅ. De ligger her og ikke i lib/i18n.ts, fordi hele Copy-objektet
 * serialiseres inn i HTML-en på alle sider, og med bryteren AV skal HTML-en ikke inneholde noe av dette.
 */
export const ETIKETTER = {
  nb: { annonse: "Annonse", samtykke: "Samtykkeinnstillinger" },
  sv: { annonse: "Annons", samtykke: "Samtyckesinställningar" },
  en: { annonse: "Advertisement", samtykke: "Consent settings" },
  de: { annonse: "Anzeige", samtykke: "Datenschutz-Einstellungen" },
};

/** Format og reservert høyde (px) per plass. Merkelapp 28 px + flate 100 (H) eller 250 (R). */
export const PLASS_FORMAT = { "H-1": "H", "R-2": "R", "H-3": "H", "R-1": "R", "H-2": "H" };
export const RESERVERT_HOYDE = { H: 128, R: 278 };

/** Alle rute-typer i lib/katalog.ts. Testen sjekker at lista stemmer med typen Rute. */
export const RUTE_KINDER = [
  "hjem",
  "sesong",
  "ferieUke",
  "fylke",
  "skoleruta",
  "skolerutaHub",
  "kommuner",
  "type",
  "typeKommune",
  "leir",
  "fremhevet",
  "personvern",
  "ferieKommune",
  "global",
];

/** Aldri annonser: /arrangor/ (kind «fremhevet») og personvernsidene. */
export const UTELATT_KINDER = ["fremhevet", "personvern"];

export const TREDJE_PLASS_MIN_KORT = 9;
export const MAKS_PLASSER = 3;

/**
 * Hvilke plasser en side får, etter plasseringskart.md.
 * @param {{kind: string, indekserbar: boolean, antallKort: number, tom: boolean, ukerader?: number, innholdsseksjoner?: number}} side
 * @returns {string[]} plassnavn i rekkefølge nedover siden
 */
export function annonsePlasser({ kind, indekserbar, antallKort, tom, ukerader = 0, innholdsseksjoner = 0 }) {
  if (!RUTE_KINDER.includes(kind)) return [];
  if (UTELATT_KINDER.includes(kind)) return [];
  if (!indekserbar) return []; // noindex-sider
  if (tom) return []; // tomme lister
  if (kind === "global" || kind === "kommuner") return [];
  if (kind === "hjem") return ["H-1", "R-2"];
  if (kind === "leir") {
    // Bare når en innholdsseksjon står mellom påmeldingsblokken og annonsen: «Flere tilbud» (kommune, ev. fylke)
    // eller ukeradene. R-1 kommer etter første seksjon. H-2 kommer etter en andre seksjon, så to annonser aldri står sammen.
    if (innholdsseksjoner >= 2) return ["R-1", "H-2"];
    if (innholdsseksjoner === 1 || ukerader > 1) return ["R-1"];
    return [];
  }
  const plasser = ["H-1", "R-2"];
  if (antallKort >= TREDJE_PLASS_MIN_KORT && kind !== "skolerutaHub") plasser.push("H-3");
  return plasser.slice(0, MAKS_PLASSER);
}
