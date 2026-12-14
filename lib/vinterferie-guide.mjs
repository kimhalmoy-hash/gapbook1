/**
 * Fyller datatall i vinterferie-guiden fra samme kilder som kommunelisten.
 * Ingen hardkodede kommunetall, og ingen hardkodet nettadresse.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { ferieUkeNummer, uavklartFor, verifiserteISesong } from "./pure.mjs";
import { parseSkolekalender } from "./skolekalender.mjs";

const MND = ["", "januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"];

const FYLKE_REKKE = [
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

export function ogListe(navn) {
  if (!navn.length) return "";
  if (navn.length === 1) return navn[0];
  return `${navn.slice(0, -1).join(", ")} og ${navn[navn.length - 1]}`;
}

export function periodeTekst(fra, til) {
  if (!fra || !til) return "";
  const [, m1, d1] = fra.split("-").map(Number);
  const [, m2, d2] = til.split("-").map(Number);
  if (m1 === m2) return `${d1}.–${d2}. ${MND[m1]}`;
  return `${d1}. ${MND[m1]}–${d2}. ${MND[m2]}`;
}

function typiskPeriode(rader) {
  const teller = new Map();
  for (const rad of rader) {
    const k = `${rad.datoFra}|${rad.datoTil}`;
    teller.set(k, (teller.get(k) || 0) + 1);
  }
  let best = null;
  let n = -1;
  for (const [k, ant] of teller) {
    if (ant > n) {
      best = k;
      n = ant;
    }
  }
  if (!best) return { tekst: "", typisk: false, antall: 0 };
  const [fra, til] = best.split("|");
  return { tekst: periodeTekst(fra, til), typisk: n < rader.length, antall: n, fra, til };
}

/** Alle norske kommuner per fylke, fra data/kalender/no.csv (master fra 2026-12-14). Én telling per kommunenummer. */
function fylkeFil(rot = process.cwd()) {
  const fil = path.join(rot, "data", "kalender", "no.csv");
  const { rader } = parseSkolekalender(readFileSync(fil, "utf8"));
  const kommuner = new Map();
  for (const rad of rader) {
    if (rad.region_niva !== "kommune" || !rad.region_kode || !rad.overordnet_region) continue;
    if (!kommuner.has(rad.region_kode)) kommuner.set(rad.region_kode, rad.overordnet_region);
  }
  const antall = new Map();
  for (const fylke of kommuner.values()) antall.set(fylke, (antall.get(fylke) || 0) + 1);
  return { totalt: kommuner.size, perFylke: antall };
}

/** Samme utvalg som kommunelisten på /vinterferie/: verifisert skolerute for sesongen. */
export function vinterferieStatistikk(rader, aar = 2027, rot = process.cwd()) {
  const alle = fylkeFil(rot);
  const verifiserte = verifiserteISesong(rader, "vinter", aar);
  const uavklarte = rader
    .filter((rad) => rad.vinterferie?.datoFra && uavklartFor(rad, "vinter"))
    .map((rad) => rad.kommune)
    .sort((a, b) => a.localeCompare(b, "nb"));
  const perUke = new Map();
  for (const rad of verifiserte) {
    const uke = rad.uke ?? ferieUkeNummer(rad.datoFra, rad.datoTil, rad.vinterferie?.uke);
    if (uke == null) continue;
    if (!perUke.has(uke)) perUke.set(uke, []);
    perUke.get(uke).push(rad);
  }
  for (const liste of perUke.values()) liste.sort((a, b) => a.kommune.localeCompare(b.kommune, "nb") || a.fylke.localeCompare(b.fylke, "nb"));
  return { verifiserte, uavklarte, alle, perUke };
}

function sorterFylker(navn) {
  return [...navn].sort((a, b) => {
    const ia = FYLKE_REKKE.indexOf(a);
    const ib = FYLKE_REKKE.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, "nb");
  });
}

function hvorTekst(rader, uke) {
  const per = new Map();
  for (const rad of rader) per.set(rad.fylke, (per.get(rad.fylke) || 0) + 1);
  const fylker = sorterFylker(per.keys());
  if (uke === 7) {
    const rogaland = per.get("Rogaland") || 0;
    const vestland = per.get("Vestland") || 0;
    const nordland = rader.filter((r) => r.fylke === "Nordland").map((r) => r.kommune);
    return `${rogaland} ${rogaland === 1 ? "kommune" : "kommuner"} i Rogaland, ${vestland === 5 ? "fem" : vestland} i Vestland og ${ogListe(nordland)} i Nordland`;
  }
  if (uke === 9) {
    const buskerud = per.get("Buskerud") || 0;
    const vestland = per.get("Vestland") || 0;
    const bergen = rader.some((r) => r.kommune === "Bergen") ? ", deriblant Bergen" : "";
    return `${buskerud} kommuner i Buskerud og ${vestland} kommuner i Vestland${bergen}`;
  }
  // uke 8 og andre: fylker, med vestland som tillegg hvis det også har andre uker
  const utenVestland = fylker.filter((f) => f !== "Vestland");
  const vestland = per.get("Vestland") || 0;
  const nordlandUten = rader.filter((r) => r.fylke === "Nordland").length;
  let tekst = `Kommuner i ${ogListe(utenVestland)}`;
  if (vestland) tekst += `, pluss ${vestland} kommuner i Vestland`;
  return tekst;
}

function korteFinnmark(rader) {
  const korte = rader.filter((rad) => rad.datoFra !== typiskPeriode(rader).fra || rad.datoTil !== typiskPeriode(rader).til);
  const grupper = new Map();
  for (const rad of korte) {
    const k = `${rad.datoFra}|${rad.datoTil}`;
    if (!grupper.has(k)) grupper.set(k, []);
    grupper.get(k).push(rad);
  }
  return [...grupper.entries()].map(([k, liste]) => {
    const [fra, til] = k.split("|");
    const dager = Math.round((Date.parse(`${til}T00:00:00Z`) - Date.parse(`${fra}T00:00:00Z`)) / 86400000) + 1;
    return { fra, til, dager, liste };
  });
}

export function kalenderMarkdown(stat) {
  const { verifiserte, uavklarte, alle, perUke } = stat;
  const uker = [...perUke.keys()].sort((a, b) => a - b);
  const linjer = [];
  linjer.push("## Når er vinterferien 2027?");
  linjer.push("");
  let ingress = `Datoene under er bare fra kommuner med *verifisert* skolerute (${verifiserte.length} av ${alle.totalt} kommuner). Kommuner uten verifisert dato vises når skoleruta er avklart.`;
  if (uavklarte.length) {
    ingress += ` ${ogListe(uavklarte)} har status *uavklart* og er ikke med i tallene eller i listene under.`;
  }
  linjer.push(ingress);
  linjer.push("");
  linjer.push("| Uke | Dato (2027) | Verifiserte kommuner | Hvor (bare verifiserte) |");
  linjer.push("|---|---|---:|---|");
  for (const uke of uker) {
    const rader = perUke.get(uke);
    const typ = typiskPeriode(rader);
    const dato = typ.typisk ? `typisk ${typ.tekst}` : typ.tekst;
    linjer.push(`| [Uke ${uke}](/vinterferie/uke-${uke}/) | ${dato} | ${rader.length} | ${hvorTekst(rader, uke)} |`);
  }
  linjer.push("");

  for (const uke of uker) {
    const rader = perUke.get(uke);
    const typ = typiskPeriode(rader);
    const dato = typ.typisk ? `typisk ${typ.tekst}` : typ.tekst;
    linjer.push(`### Uke ${uke}: ${dato} 2027 (${rader.length} kommuner)`);
    linjer.push("");
    if (uke === 8) {
      const korte = korteFinnmark(rader);
      linjer.push(`I ${typ.antall} av disse kommunene er vinterferien ${typ.tekst}.`);
      if (korte.length) linjer.push(" Enkelte kommuner har kortere fri, se under.");
      linjer.push("");
      linjer.push("| Fylke | Verifiserte kommuner i uke 8 | Kommuner i fylket |");
      linjer.push("|---|---:|---:|");
      const per = new Map();
      for (const rad of rader) {
        if (!per.has(rad.fylke)) per.set(rad.fylke, []);
        per.get(rad.fylke).push(rad);
      }
      for (const fylke of sorterFylker(per.keys())) {
        linjer.push(`| ${fylke} | ${per.get(fylke).length} | ${alle.perFylke.get(fylke) || per.get(fylke).length} |`);
      }
      linjer.push("");
      const vestland = per.get("Vestland") || [];
      if (vestland.length) {
        linjer.push(
          `De ${vestland.length} verifiserte kommunene i Vestland med uke 8 er ${ogListe(vestland.map((r) => r.kommune))}.`,
        );
        linjer.push("");
      }
      if (korte.length) {
        linjer.push("**Kortere vinterferie:**");
        linjer.push("");
        for (const g of korte) {
          const fylker = ogListe([...new Set(g.liste.map((r) => r.fylke))]);
          linjer.push(
            `${ogListe(g.liste.map((r) => r.kommune))} (${fylker}) har fri ${periodeTekst(g.fra, g.til)} (${g.dager} ${g.dager === 1 ? "dag" : "dager"}).`,
          );
          linjer.push("");
        }
      }
    } else {
      const per = new Map();
      for (const rad of rader) {
        if (!per.has(rad.fylke)) per.set(rad.fylke, []);
        per.get(rad.fylke).push(rad);
      }
      for (const fylke of sorterFylker(per.keys())) {
        const liste = per.get(fylke);
        linjer.push(`**${fylke} (${liste.length}):** ${ogListe(liste.map((r) => r.kommune))}.`);
        linjer.push("");
      }
    }
  }

  linjer.push("## Alle kommuner i listen, etter uke og fylke");
  linjer.push("");
  for (const uke of uker) {
    const rader = perUke.get(uke);
    const typ = typiskPeriode(rader);
    linjer.push(`### Uke ${uke} (${typ.typisk ? typ.tekst + " med mindre annet er nevnt" : typ.tekst})`);
    linjer.push("");
    const per = new Map();
    for (const rad of rader) {
      if (!per.has(rad.fylke)) per.set(rad.fylke, []);
      per.get(rad.fylke).push(rad);
    }
    for (const fylke of sorterFylker(per.keys())) {
      const liste = per.get(fylke);
      const bit = liste
        .map((rad) => {
          const typisk = typ.fra && rad.datoFra === typ.fra && rad.datoTil === typ.til;
          return typisk ? rad.kommune : `${rad.kommune} (${periodeTekst(rad.datoFra, rad.datoTil)})`;
        })
        .sort((a, b) => a.localeCompare(b, "nb"));
      linjer.push(`**${fylke}:** ${ogListe(bit)}.`);
      linjer.push("");
    }
  }
  return linjer.join("\n");
}

function vinterTilbud(leirer, aar = 2027) {
  return leirer.filter(
    (e) => !e.dod && e.lenkestatus !== "utløpt" && !e.demo && String(e.sesong) === `vinter${aar}`,
  );
}

export function tilbudOppsummering(leirer, aar = 2027) {
  const alle = vinterTilbud(leirer, aar);
  const forventet = alle.filter((e) => e.status === "forventet").length;
  const bekreftet = alle.length - forventet;
  return `**${bekreftet} bekreftede og ${forventet} forventede tilbud** (${alle.length} lagt inn på [/vinterferie/](/vinterferie/)). Lenken går til tilbudets side. Ingen priser er tatt med her; se pris hos arrangøren.`;
}

export function tilbudTallFor(leirer, kommune, aar = 2027) {
  const alle = vinterTilbud(leirer, aar).filter((e) => e.kommune === kommune);
  const forventet = alle.filter((e) => e.status === "forventet").length;
  const bekreftet = alle.length - forventet;
  return `**${bekreftet} bekreftet, ${forventet} forventet.**`;
}

export function skolefriFor(rad) {
  if (!rad?.vinterferie?.datoFra) return "";
  const uke = ferieUkeNummer(rad.vinterferie.datoFra, rad.vinterferie.datoTil, rad.vinterferie.uke);
  const dato = periodeTekst(rad.vinterferie.datoFra, rad.vinterferie.datoTil);
  const slug = rad.slug;
  return `Skolefri i 2027: **Uke ${uke}**, ${dato} (kilde: kommunelisten, se også [Skoleruta](/skoleruta/${slug}/)).`;
}

/** Bytt ut {{kalender}}, {{tilbudOppsummering}}, {{tilbudTall:Kommune}} og {{skolefri:Kommune}}. */
export function fyllVinterferieGuide(md, rader, leirer, aar = 2027, rot = process.cwd()) {
  const stat = vinterferieStatistikk(rader, aar, rot);
  let ut = md.replaceAll("{{kalender}}", kalenderMarkdown(stat).trim());
  ut = ut.replaceAll("{{tilbudOppsummering}}", tilbudOppsummering(leirer, aar));
  ut = ut.replace(/\{\{tilbudTall:([^}]+)\}\}/g, (_, kommune) => tilbudTallFor(leirer, kommune.trim(), aar));
  const byNavn = new Map(rader.map((rad) => [rad.kommune, rad]));
  ut = ut.replace(/\{\{skolefri:([^}]+)\}\}/g, (_, kommune) => skolefriFor(byNavn.get(kommune.trim())));
  if (/\{\{/.test(ut)) {
    const resten = [...ut.matchAll(/\{\{[^}]+\}\}/g)].map((m) => m[0]);
    throw new Error(`Uutfylte plassholdere i vinterferie-guiden: ${resten.join(", ")}`);
  }
  return ut;
}
