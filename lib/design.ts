import type { Locale } from "@/lib/i18n";

export const TYPE_FARGE: Record<string, string> = {
  // Natur og friluft
  naturleir: "#7EDFA5",
  overnattingsleir: "#7EDFA5",
  // Idrett
  idrettsleir: "#FF9B7A",
  fotballskole: "#FF9B7A",
  turn: "#FF9B7A",
  klatring: "#FF9B7A",
  skikurs: "#FF9B7A",
  skoyter: "#FF9B7A",
  multiaktivitet: "#FF9B7A",
  // Ridning
  ridning: "#FFB25C",
  rideleir: "#FFB25C",
  // Gaming, koding og realfag
  "gaming-kodekurs": "#8ED6F7",
  kodekurs: "#8ED6F7",
  "realfag-forskerkurs": "#8ED6F7",
  vitenskap: "#8ED6F7",
  sjakk: "#8ED6F7",
  // Kreativt verksted
  "kreativt-verksted": "#FFE066",
  "museum-ferieprogram": "#FFE066",
  "bibliotek-ferieprogram": "#FFE066",
  // Svømming og vann
  svomming: "#9DE3E0",
  seilleir: "#9DE3E0",
  "vannsport-seilleir": "#9DE3E0",
  "skoyter-bading-apent-tilbud": "#9DE3E0",
  // Musikk
  musikk: "#C9B6FF",
  // Teater og dans
  teater: "#FFB3C7",
  dans: "#FFB3C7",
};

export function typeFarge(typeSlug: string): string {
  return TYPE_FARGE[typeSlug] || "#EFE9DC";
}

/**
 * Sammenslåtte UI-grupper for overlappende aktivitetstyper (designbrief side 10).
 * Alle eksisterende URL-er beholdes uendret i katalog/sitemap; dette gjelder bare visning og filtrering i UI.
 */
const TYPE_GRUPPE: Record<string, string> = {
  rideleir: "ridning",
  ridning: "ridning",
  seilleir: "vannsport",
  "vannsport-seilleir": "vannsport",
  "gaming-kodekurs": "gaming-koding",
  kodekurs: "gaming-koding",
  "realfag-forskerkurs": "realfag",
  vitenskap: "realfag",
};

const TYPE_GRUPPE_LABEL: Record<string, Record<Locale, string>> = {
  ridning: { nb: "Ridning", sv: "Ridning", en: "Horse riding" },
  vannsport: { nb: "Sjø og vannsport", sv: "Hav och vattensport", en: "Sea and watersports" },
  "gaming-koding": { nb: "Gaming og koding", sv: "Spel och programmering", en: "Gaming and coding" },
  realfag: { nb: "Realfag", sv: "Naturvetenskap", en: "Science" },
};

export function typeGruppeNokkel(typeSlug: string): string {
  return TYPE_GRUPPE[typeSlug] || typeSlug;
}

export function typeVisningsNavn(typeSlug: string, fallbackLabel: string, locale: Locale): string {
  const gruppe = TYPE_GRUPPE[typeSlug];
  if (gruppe && TYPE_GRUPPE_LABEL[gruppe]) {
    return TYPE_GRUPPE_LABEL[gruppe][locale] || TYPE_GRUPPE_LABEL[gruppe].nb;
  }
  return fallbackLabel;
}

export const FERIE_FARGE: Record<"host" | "vinter" | "paske" | "sommer", string> = {
  host: "#FFB25C",
  vinter: "#8ED6F7",
  paske: "#FFE066",
  sommer: "#7EDFA5",
};

export type StatusMerke = {
  kode: "apen" | "forventet" | "sjekk";
  label: string;
  bg: string;
};

/**
 * Bare disse tre statusmerkelappene (designbrief side 5):
 * 1. Påmelding åpen (#C9F2D8) — kilden bekrefter åpen påmelding
 * 2. Forventet 2027 (#FFE066) — fjorårets tilbud, årets dato ikke publisert
 * 3. Sjekk hos arrangør (#EFE9DC) — ukjent status eller annet
 */
export function statusMerke(
  camp: { status: "verifisert" | "delvis" | "forventet"; pameldingStatus?: string | null; sesong?: string },
  locale: Locale | "de",
): StatusMerke {
  if (camp.pameldingStatus === "apen" && camp.status !== "forventet") {
    return {
      kode: "apen",
      label: locale === "de" ? "Anmeldung offen" : locale === "sv" ? "Anmälan öppen" : locale === "en" ? "Registration open" : "Påmelding åpen",
      bg: "#C9F2D8",
    };
  }
  if (camp.status === "forventet") {
    const aar = camp.sesong?.match(/(\d{4})$/)?.[1] || "2027";
    return {
      kode: "forventet",
      label: locale === "de" ? `Voraussichtlich ${aar}` : locale === "sv" ? `Förväntat ${aar}` : locale === "en" ? `Expected ${aar}` : `Forventet ${aar}`,
      bg: "#FFE066",
    };
  }
  return {
    kode: "sjekk",
    label: locale === "de" ? "Beim Veranstalter prüfen" : locale === "sv" ? "Kolla hos arrangör" : locale === "en" ? "Check with organiser" : "Sjekk hos arrangør",
    bg: "#EFE9DC",
  };
}

/**
 * «5.–7. trinn» i tittel og «10–13 år» i alder: velg én form (alder), og flytt trinn til merknaden (designbrief side 10).
 */
export function rensTrinnITittel(tittel: string, alderLabel: string | null): { tittel: string; trinnMerknad: string | null } {
  if (!alderLabel) return { tittel, trinnMerknad: null };
  // Matcher f.eks. « (5.–7. trinn)» eller «, 4.–10. trinn» inne i parentes
  const mFull = tittel.match(/\s*\(([^()]*\b\d+\.?(?:[–-]\d+\.?)?\s*trinn[^()]*)\)/i);
  if (!mFull) return { tittel, trinnMerknad: null };
  const inni = mFull[1].trim();
  // Hvis parentesen bare er trinn (f.eks. "5.–7. trinn"), fjern hele parentesen
  if (/^\d+\.?(?:\s*[–-]\s*\d+\.?)?\s*trinn$/i.test(inni)) {
    return {
      tittel: tittel.replace(mFull[0], "").replace(/\s{2,}/g, " ").trim(),
      trinnMerknad: inni,
    };
  }
  // Hvis parentesen har ekstra tekst som "(fritidsklubb, 4.–10. trinn)", behold "fritidsklubb"
  const trinnDel = inni.match(/,?\s*(\d+\.?(?:\s*[–-]\s*\d+\.?)?\s*trinn)/i);
  if (trinnDel) {
    const rest = inni.replace(trinnDel[0], "").replace(/^,\s*|,\s*$/g, "").trim();
    const erstatt = rest ? ` (${rest})` : "";
    return {
      tittel: tittel.replace(mFull[0], erstatt).replace(/\s{2,}/g, " ").trim(),
      trinnMerknad: trinnDel[1].trim(),
    };
  }
  return { tittel, trinnMerknad: null };
}

export function utgiverTekst(locale: Locale | "de"): string {
  if (locale === "sv") return "Utgivare: Hendt AS, org.nr. 935 113 601";
  if (locale === "de") return "Herausgeber: Hendt AS, Org.-Nr. 935 113 601";
  if (locale === "en") return "Publisher: Hendt AS, org. no. 935 113 601";
  return "Utgiver: Hendt AS, org.nr. 935 113 601";
}
