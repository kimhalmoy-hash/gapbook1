/**
 * W-016 punkt 1, 3 og 4: kort for land-, region- og bysidene i SE, DE, AT, GB og IE,
 * i samme format som kortene på de norske feriesidene (CampView).
 * Lenken på kortet går til arrangøren, som før. Ingen nye ruter og ingen dataendringer.
 */
import { campUker, erForventetUtenUke, ukeManglerTekst, formaterUkeTall, gruppeNokkel, ukeListe, synlig } from "@/lib/pure.mjs";
import { sorterUkerFor } from "@/lib/sortering.mjs";
import { oversettNavnetillegg } from "@/lib/navnetillegg.mjs";
import { regionSlug, stedSlug } from "@/lib/slug-tabell.mjs";
import type { CampView, Leir } from "@/lib/katalog";

export type Landsprak = "de" | "sv" | "en";

export function landsprakFor(maal: string | null | undefined): Landsprak {
  const s = String(maal || "").slice(0, 2);
  return s === "de" ? "de" : s === "sv" ? "sv" : "en";
}

const ORD = {
  de: {
    week: "Woche",
    weekMissing: "Woche nicht angegeben",
    ageRange: "{fra}–{til} Jahre",
    fromAge: "ab {fra} Jahren",
    toAge: "bis {til} Jahre",
    free: "Gratis",
    checked: "Zuletzt geprüft {dato}",
    expected: "Voraussichtlich {aar}",
    partial: "Beim Veranstalter prüfen",
    intl: "de-DE",
  },
  sv: {
    week: "Vecka",
    weekMissing: "Vecka ej angiven",
    ageRange: "{fra}–{til} år",
    fromAge: "från {fra} år",
    toAge: "till och med {til} år",
    free: "Gratis",
    checked: "Senast kollad {dato}",
    expected: "Förväntat {aar}",
    partial: "Kolla hos arrangör",
    intl: "sv-SE",
  },
  en: {
    week: "Week",
    weekMissing: "Week not stated",
    ageRange: "{fra}–{til} years",
    fromAge: "from age {fra}",
    toAge: "up to age {til}",
    free: "Free",
    checked: "Last checked {dato}",
    expected: "Expected {aar}",
    partial: "Check with organiser",
    intl: "en-GB",
  },
} as const;

export function landord(sprak: Landsprak) {
  return ORD[sprak];
}

function fyll(mal: string, v: Record<string, string | number>) {
  return mal.replace(/\{([^}]+)\}/g, (_, k) => String(v[k] ?? ""));
}

function dato(iso: string | null | undefined, sprak: Landsprak, maal: string | null | undefined) {
  if (!iso) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const intl = maal && /^(de|sv|en)-/.test(maal) ? maal : ORD[sprak].intl;
  return new Intl.DateTimeFormat(intl, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

function periode(fra: string | null, til: string | null, sprak: Landsprak, maal: string | null | undefined) {
  if (!fra && !til) return null;
  if (fra && til && fra !== til) return dato(fra, sprak, maal) + "–" + dato(til, sprak, maal);
  return dato(fra || til, sprak, maal);
}

function alderTekst(fra: number | null, til: number | null, sprak: Landsprak) {
  const o = ORD[sprak];
  if (fra != null && til != null) return fyll(o.ageRange, { fra, til });
  if (fra != null) return fyll(o.fromAge, { fra });
  if (til != null) return fyll(o.toAge, { til });
  return null;
}

export type GlobalLeir = Leir & {
  region?: string | null;
  regionNavn?: string | null;
  valuta?: string | null;
  prisBelop?: number | null;
  gratis?: boolean;
  kategori?: string | null;
};

/** Aktivitetstype for filteret, fra type og kategori i dataene. */
export function landType(e: GlobalLeir): string {
  const t = String(e.type || "").toLowerCase();
  const k = String(e.kategori || "").toLowerCase();
  if (/fotball/.test(t)) return "fotballskole";
  if (/seil|vannsport/.test(t)) return "vannsport";
  if (/ridning/.test(t) || k === "ridning") return "ridning";
  if (/ishockey|hockey|skøyter|skoyter/.test(t)) return "ski-og-is";
  if (k === "idrett" || /idrett|tennis|rugby|innebandy|bordtennis|basketball|alpint/.test(t)) return "idrettsleir";
  if (k === "natur" || /natur|friluft|dyr|skog|survival/.test(t)) return "naturleir";
  if (k === "kreativt" || k.startsWith("museum") || /kreativ|museum/.test(t)) return "kreativt-verksted";
  if (k === "musikk/scene" || /musikk|dans|drama|teater|sirkus/.test(t)) return "scene";
  if (k === "realfag") return "teknologi";
  return "multiaktivitet";
}

function prisTekst(liste: GlobalLeir[], sprak: Landsprak) {
  const o = ORD[sprak];
  if (liste.every((e) => e.gratis || e.prisBelop === 0)) return o.free;
  const med = liste.filter((e) => e.prisBelop != null);
  if (!med.length) return null;
  const min = med.reduce((a, b) => ((a.prisBelop as number) <= (b.prisBelop as number) ? a : b));
  const belop = new Intl.NumberFormat(ORD[sprak].intl, { maximumFractionDigits: 0 }).format(min.prisBelop as number);
  const tekst = min.valuta ? belop + " " + min.valuta : belop;
  const ulike = new Set(med.map((e) => e.prisBelop)).size > 1;
  if (!ulike) return tekst;
  return (sprak === "de" ? "ab " : sprak === "sv" ? "från " : "from ") + tekst;
}

/**
 * Lager kort for tilbudene på en landside. alle er alle globale rader, slik at et kort
 * som samler flere uker (samme arrangør, navn og sted) viser alle ukene.
 */
export function lagLandkort(sideLeirer: GlobalLeir[], alle: GlobalLeir[], maal: string | null | undefined, iDag: string): CampView[] {
  const sprak = landsprakFor(maal);
  const o = ORD[sprak];
  const medlemmerAv = new Map<string, GlobalLeir[]>();
  for (const e of alle) {
    if (!synlig(e, iDag)) continue;
    const k = gruppeNokkel(e);
    if (!medlemmerAv.has(k)) medlemmerAv.set(k, []);
    medlemmerAv.get(k)!.push(e);
  }
  const ut: CampView[] = [];
  for (const rep0 of sideLeirer) {
    const gruppe = (medlemmerAv.get(gruppeNokkel(rep0)) || [rep0]).filter(
      (e) => e.land === rep0.land && regionSlug(e.region) === regionSlug(rep0.region) && stedSlug(e) === stedSlug(rep0),
    );
    const medlemmer = gruppe.length ? gruppe : [rep0];
    const rep = medlemmer.find((e) => e.id === rep0.id) || rep0;
    const uker = [...new Set(medlemmer.flatMap((e) => campUker(e)))].sort();
    const uketall = [...new Set(medlemmer.flatMap((e) => ukeListe(e.uke)))].sort((a, b) => a - b);
    const fra = medlemmer.map((e) => e.datoFra).filter((d): d is string => !!d).sort();
    const til = medlemmer.map((e) => e.datoTil).filter((d): d is string => !!d).sort();
    const alderLabel = alderTekst(rep.alderFra, rep.alderTil, sprak);
    const stedNavn = rep.by || rep.kommune;
    const regionNavn = rep.regionNavn || "";
    const sjekket = medlemmer.map((e) => e.kildeSjekket).filter((d): d is string => !!d).sort().at(-1) || null;
    const priser = medlemmer.map((e) => e.prisBelop).filter((p): p is number => p != null);
    const status = medlemmer.some((e) => e.status === "verifisert") ? "verifisert" : medlemmer.some((e) => e.status === "delvis") ? "delvis" : "forventet";
    const aar = Number(String(rep.sesong).match(/(\d{4})$/)?.[1] || 2027);
    const rSlug = regionSlug(rep.region) || "";
    const sSlug = stedSlug(rep) || "";
    ut.push({
      id: rep.id,
      href: rep.url,
      tittel: oversettNavnetillegg(rep.tittel, maal),
      tilbyder: rep.tilbyder,
      url: rep.url,
      tilbyderUrl: rep.tilbyderUrl,
      typeSlug: landType(rep),
      typeLabel: landType(rep),
      kommune: stedNavn,
      kommuneSlug: rSlug + "--" + sSlug,
      land: rep.land,
      regionSlug: rSlug,
      regionNavn,
      sted: stedNavn && regionNavn && stedNavn !== regionNavn ? stedNavn + ", " + regionNavn : stedNavn || regionNavn,
      uker,
      sorterUker: sorterUkerFor(medlemmer),
      ukeLabel: medlemmer.every((e) => erForventetUtenUke(e))
        ? ukeManglerTekst(sprak)
        : uketall.length ? o.week + " " + formaterUkeTall(uketall) : o.weekMissing,
      fjoraarsUker: null,
      datoLabel: fra.length ? periode(fra[0], til.at(-1) || null, sprak, maal) : null,
      alderLabel,
      alderFra: rep.alderFra,
      alderTil: rep.alderTil,
      prisNok: priser.length ? Math.min(...priser) : null,
      prisLabel: prisTekst(medlemmer, sprak),
      prisNotat: null,
      pameldingStatus: medlemmer.some((e) => e.pameldingStatus === "apen") ? "apen" : (rep.pameldingStatus ?? null),
      status,
      statusLabel: status === "forventet" ? fyll(o.expected, { aar }) : status === "delvis" ? o.partial : null,
      notat: null,
      fremhevet: false,
      demo: medlemmer.every((e) => e.demo),
      utenPamelding: false,
      gratis: medlemmer.every((e) => e.gratis || e.prisBelop === 0),
      pameldingLabel: null,
      apnerLabel: null,
      sjekketLabel: sjekket ? fyll(o.checked, { dato: dato(sjekket, sprak, maal) || sjekket }) : null,
      sesong: rep.sesong,
      sesonger: [...new Set(medlemmer.map((e) => e.sesong))],
      kortLinje: null,
      ferieBadge: null,
      datoFra: fra[0] || null,
      notatIListe: null,
      aldre: medlemmer.map((e) => ({ fra: e.alderFra, til: e.alderTil })),
      ukerader: [],
    });
  }
  // Samme bynavn i to regioner får regionen med i filternavnet.
  const regionerForNavn = new Map<string, Set<string>>();
  for (const c of ut) {
    if (!regionerForNavn.has(c.kommune)) regionerForNavn.set(c.kommune, new Set());
    regionerForNavn.get(c.kommune)!.add(c.regionSlug);
  }
  for (const c of ut) {
    if ((regionerForNavn.get(c.kommune)?.size || 0) > 1 && c.regionNavn && c.regionNavn !== c.kommune) {
      c.kommune = c.kommune + ", " + c.regionNavn;
    }
  }
  return ut;
}
