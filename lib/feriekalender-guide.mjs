/**
 * Felles tall fra data/kalender/no.csv til sesongguider.
 * Kommunetall og uker kommer herfra, ikke fra hardkodet tekst.
 */
import { kilderFor, lesSkolekalender } from "./skolekalender.mjs";
import { heleFerieuker, grupperLeirer, besteStatus, synlig } from "./pure.mjs";
import { ogListe, periodeTekst } from "./vinterferie-guide.mjs";

export { ogListe, periodeTekst };

export const SKOLEAR = "2026/27";

export const FYLKE_REKKE = [
  "Oslo",
  "Akershus",
  "Østfold",
  "Innlandet",
  "Buskerud",
  "Vestfold",
  "Telemark",
  "Agder",
  "Rogaland",
  "Vestland",
  "Møre og Romsdal",
  "Trøndelag",
  "Nordland",
  "Troms",
  "Finnmark",
];

export const TI_STORSTE = [
  "Oslo",
  "Bergen",
  "Trondheim",
  "Stavanger",
  "Bærum",
  "Kristiansand",
  "Drammen",
  "Asker",
  "Lillestrøm",
  "Fredrikstad",
];

const DAG_KORT = { 1: "man", 2: "tir", 3: "ons", 4: "tor", 5: "fre" };

export function iDag() {
  return new Date().toISOString().slice(0, 10);
}

export function sorterFylker(navn) {
  return [...navn].sort((a, b) => {
    const ia = FYLKE_REKKE.indexOf(a);
    const ib = FYLKE_REKKE.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b, "nb");
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

export function slugKart(skolerute) {
  const kart = new Map();
  for (const rad of skolerute) kart.set(rad.kommune, rad.slug);
  return kart;
}

export function ukeFraIso(felt) {
  const m = String(felt || "").match(/-W(\d+)$/);
  return m ? Number(m[1]) : null;
}

export function ferieRader(type, skolear = SKOLEAR) {
  return lesSkolekalender().filter(
    (r) => r.region_niva === "kommune" && r.skolear === skolear && r.ferie_type === type,
  );
}

export function kommuneAntall(skolear = SKOLEAR) {
  return new Set(
    lesSkolekalender()
      .filter((r) => r.region_niva === "kommune" && r.skolear === skolear)
      .map((r) => r.region),
  ).size;
}

export function anriket(rad) {
  const uker = rad.fra && rad.til ? heleFerieuker(rad.fra, rad.til) : [];
  const forsteUke = uker[0]?.uke ?? null;
  const sisteUke = uker.at(-1)?.uke ?? null;
  const isoFra = ukeFraIso(rad.iso_uke_fra);
  const isoTil = ukeFraIso(rad.iso_uke_til);
  return {
    kommune: rad.region,
    fylke: rad.overordnet_region,
    fra: rad.fra,
    til: rad.til,
    uker,
    forsteUke,
    sisteUke,
    ukeSpan: ukeSpennTekst(forsteUke, sisteUke),
    isoFra,
    isoTil,
    isoSpan: ukeSpennTekst(isoFra, isoTil),
    kilder: kilderFor(rad),
    merknad: rad.merknad,
    status: rad.status,
    raw: rad,
  };
}

export function ukeSpennTekst(fra, til) {
  if (fra == null) return "";
  if (til == null || fra === til) return String(fra);
  return `${fra}–${til}`;
}

export function delOpp(type, skolear = SKOLEAR) {
  const rader = ferieRader(type, skolear);
  return {
    verifisert: rader.filter((r) => r.status === "verifisert").map(anriket),
    uavklart: rader.filter((r) => r.status === "uavklart").map(anriket),
    ikkeFunnet: rader.filter((r) => r.status === "ikke funnet").map(anriket),
  };
}

export function utenSkoleruta(liste, slugs) {
  return liste.filter((r) => !slugs.has(r.kommune));
}

export function finnKommune(liste, navn) {
  return liste.find((r) => r.kommune === navn) || null;
}

export function kildeEtikett(url) {
  if (!url) return "offisiell kilde";
  try {
    const u = new URL(url);
    const vert = u.hostname.replace(/^www\./, "");
    if (vert === "lovdata.no") {
      const type = u.pathname.match(/\/dokument\/([^/]+)\//i)?.[1]?.toUpperCase();
      const forskrift = u.pathname.match(/forskrift\/(\d{4}-\d{2}-\d{2}-\d+)/)?.[1];
      if (type === "LF" && forskrift) return `Lovdata FOR-${forskrift}`;
      if (type === "LTII" && forskrift) return `Lovdata LTII`;
      return "Lovdata";
    }
    if (vert.endsWith(".kommune.no") || vert.endsWith("kommune.no")) return "kommunens side";
    if (vert.endsWith("fylke.no") || vert.includes("fylkeskommune")) return "fylkeskommunen";
    return "offisiell kilde";
  } catch {
    return "offisiell kilde";
  }
}

export function kildeLenker(rad) {
  if (!rad?.kilder?.length) return "";
  return rad.kilder.map((url) => `[${kildeEtikett(url)}](${url})`).join(" og ");
}

export function merkedagerTekst(rad, uke) {
  const u = rad.uker.find((x) => x.uke === uke);
  if (!u || u.hel || !u.dager?.length) return null;
  const navn = u.dager.map((d) => DAG_KORT[d] || d);
  if (navn.length === 1) return navn[0];
  return `${navn[0]}–${navn.at(-1)}`;
}

export function tellMerkedager(liste, uke, dagerLik) {
  return liste.filter((r) => {
    const tekst = merkedagerTekst(r, uke);
    if (!tekst) return false;
    return dagerLik ? tekst === dagerLik : true;
  }).length;
}

export function gruppeEtter(liste, nokkel) {
  const map = new Map();
  for (const rad of liste) {
    const k = nokkel(rad);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(rad);
  }
  return map;
}

export function fylkesTabell(verifisert) {
  const per = gruppeEtter(verifisert, (r) => r.fylke);
  const linjer = [
    "| Fylke | Verifiserte kommuner |",
    "|---|---:|",
  ];
  for (const fylke of sorterFylker(per.keys())) {
    linjer.push(`| ${fylke} | ${per.get(fylke).length} |`);
  }
  linjer.push(`| **I alt** | **${verifisert.length}** |`);
  return linjer.join("\n");
}

export function tiStorsteTabell(verifisert, ukeFelt = "ukeSpan") {
  const linjer = [
    "| Kommune | Skolefri 2027 | Uker | Offisiell kilde |",
    "|---|---|---|---|",
  ];
  for (const navn of TI_STORSTE) {
    const rad = finnKommune(verifisert, navn);
    if (!rad) continue;
    const uker = ukeFelt === "isoSpan" ? rad.isoSpan : rad.ukeSpan;
    linjer.push(
      `| ${navn} | ${periodeTekst(rad.fra, rad.til)} | ${uker} | ${kildeLenker(rad) || "—"} |`,
    );
  }
  return linjer.join("\n");
}

export function fylkesLister(liste, typisk = null) {
  const linjer = [];
  const per = gruppeEtter(liste, (r) => r.fylke);
  for (const fylke of sorterFylker(per.keys())) {
    const rader = per.get(fylke).slice().sort((a, b) => a.kommune.localeCompare(b.kommune, "nb"));
    const bit = rader.map((rad) => {
      const typiskDato = typisk && rad.fra === typisk.fra && rad.til === typisk.til;
      return typiskDato ? rad.kommune : `${rad.kommune} (${periodeTekst(rad.fra, rad.til)})`;
    });
    linjer.push(`**${fylke} (${rader.length}):** ${ogListe(bit)}.`);
    linjer.push("");
  }
  return linjer.join("\n");
}

export function typiskPeriode(liste) {
  const teller = new Map();
  for (const rad of liste) {
    const k = `${rad.fra}|${rad.til}`;
    teller.set(k, (teller.get(k) || 0) + 1);
  }
  let best = null;
  let n = 0;
  for (const [k, ant] of teller) {
    if (ant > n) {
      n = ant;
      best = k;
    }
  }
  if (!best) return null;
  const [fra, til] = best.split("|");
  return { fra, til, antall: n, tekst: periodeTekst(fra, til) };
}

/** Tilbud gruppert slik hubben viser dem (ett kort per gruppe, ikke rå rader). */
export function sesongGrupper(leirer, sesong, dag = iDag()) {
  const alle = leirer.filter((e) => !e.demo && e.sesong === sesong && synlig(e, dag));
  return grupperLeirer(alle).map((medlemmer) => ({
    medlemmer,
    status: besteStatus(medlemmer.map((m) => m.status)),
    kommune: medlemmer[0].kommune,
  }));
}

export function tilbudOppsummeringTekst(grupper, href) {
  const forventet = grupper.filter((g) => g.status === "forventet").length;
  const bekreftet = grupper.length - forventet;
  return `**${bekreftet} bekreftede og ${forventet} forventede tilbud** (${grupper.length} lagt inn på [${href}](${href})). Lenken går til tilbudets side. Ingen priser er tatt med her; se pris hos arrangøren.`;
}

export function tilbudTallTekst(grupper, kommune) {
  const alle = grupper.filter((g) => g.kommune === kommune);
  const forventet = alle.filter((g) => g.status === "forventet").length;
  const bekreftet = alle.length - forventet;
  return `**${bekreftet} bekreftet, ${forventet} forventet.**`;
}

export function skolefriTekst(rad, slugs, { isoUker = false, innIUke = false } = {}) {
  if (!rad?.fra) return "";
  const ukeFra = isoUker ? rad.isoFra : rad.forsteUke;
  const ukeTil = isoUker ? rad.isoTil : rad.sisteUke;
  let ukeBit;
  if (innIUke && ukeFra != null && ukeTil != null && ukeFra !== ukeTil) {
    ukeBit = `starter uke ${ukeFra}, varer inn i uke ${ukeTil}`;
  } else if (ukeFra != null) {
    ukeBit = ukeFra === ukeTil || ukeTil == null ? `uke ${ukeFra}` : `uke ${ukeFra}–${ukeTil}`;
  } else {
    ukeBit = "";
  }
  const deler = ["kilde: kommunelisten"];
  const slug = slugs.get(rad.kommune);
  if (slug) deler.push(`se også [Skoleruta](/skoleruta/${slug}/)`);
  else if (rad.kilder?.length) deler.push(kildeLenker(rad));
  const parentes = ukeBit ? ` (${ukeBit}; ${deler.join(", ")})` : ` (${deler.join(", ")})`;
  return `Skolefri i 2027: **${periodeTekst(rad.fra, rad.til)}**${parentes}.`;
}

export function fyllPlassholdere(md, fyll) {
  let ut = md;
  for (const [nokkel, verdi] of Object.entries(fyll)) {
    if (typeof verdi === "function") continue;
    ut = ut.replaceAll(`{{${nokkel}}}`, verdi);
  }
  ut = ut.replace(/\{\{tilbudTall:([^}]+)\}\}/g, (_, kommune) => fyll.tilbudTall(kommune.trim()));
  ut = ut.replace(/\{\{skolefri:([^}]+)\}\}/g, (_, kommune) => fyll.skolefri(kommune.trim()));
  if (/\{\{/.test(ut)) {
    const resten = [...ut.matchAll(/\{\{[^}]+\}\}/g)].map((m) => m[0]);
    throw new Error(`Uutfylte plassholdere i guiden: ${resten.join(", ")}`);
  }
  return ut;
}
