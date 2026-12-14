/**
 * Leser data/kilder/*.csv og skriver data/tilbydere.json og data/skolerute.json.
 * data/leirer.json er Supply v8 og skrives ikke over herfra.
 * Fyller ikke inn manglende felt. Skriver aldri personopplysninger.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseCsv } from "./lib/csv.mjs";
import { lagId, rensPerson, slug } from "../lib/pure.mjs";
import { parseSkolekalender } from "../lib/skolekalender.mjs";

const ROT = path.resolve(import.meta.dirname, "..");
const KILDER = path.join(ROT, "data", "kilder");

function les(navn) {
  return parseCsv(readFileSync(path.join(KILDER, navn), "utf8"));
}

function tom(verdi) {
  if (verdi == null) return null;
  const tekst = rensPerson(String(verdi).trim());
  return tekst == null || tekst === "" ? null : tekst;
}

function heltall(verdi) {
  const tekst = String(verdi ?? "").trim();
  if (!/^\d+$/.test(tekst)) return null;
  return Number(tekst);
}

function ukeVerdi(verdi) {
  const tekst = String(verdi ?? "").trim();
  if (/^\d+$/.test(tekst)) return Number(tekst);
  return tekst;
}

const STATUS = {
  verifisert: "verifisert",
  delvis: "delvis",
  forventet: "forventet",
  dato_ikke_publisert: "forventet",
};

const PAMELDING = new Set(["apen", "ikke_apnet", "full", "stengt"]);

function pameldingStatus(verdi) {
  const tekst = String(verdi ?? "").trim();
  if (!tekst) return null;
  if (!PAMELDING.has(tekst)) throw new Error(`Ukjent pamelding_status «${tekst}»`);
  return tekst;
}

function pameldingApner(verdi) {
  const tekst = String(verdi ?? "").trim();
  if (!tekst) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tekst)) throw new Error(`Ugyldig pamelding_apner «${tekst}»`);
  return tekst;
}

function skriv(navn, data) {
  writeFileSync(path.join(ROT, "data", navn), `${JSON.stringify(data, null, 2)}\n`);
}

function importerLeirer(tilbydere) {
  const nett = new Map(tilbydere.map((t) => [t.tilbyder, t.nettside]));
  const rader = les("kurs-norge-v7.csv");
  const brukt = new Set();
  const leirer = rader.map((rad) => {
    const status = STATUS[rad.status];
    if (!status) throw new Error(`Ukjent status «${rad.status}» for ${rad.kurs_navn}`);
    const tittel = tom(rad.kurs_navn);
    const tilbyder = tom(rad.tilbyder);
    const sesong = tom(rad.sesong);
    const uke = ukeVerdi(rad.uke);
    if (!tittel || !tilbyder || !sesong || uke === "") {
      throw new Error(`Mangler tittel, tilbyder, sesong eller uke: ${rad.kurs_navn}`);
    }
    let id = lagId(tilbyder, tittel, sesong, uke);
    if (brukt.has(id)) id = `${id}-${lagId(rad.url || id, "", "x", "1").slice(0, 12)}`;
    brukt.add(id);
    const nettside = nett.get(rad.tilbyder) ?? null;
    return {
      id,
      tittel,
      tilbyder,
      tilbyderUrl: nettside,
      url: tom(rad.url),
      type: tom(rad.type),
      sesong,
      uke,
      datoFra: tom(rad.dato_fra),
      datoTil: tom(rad.dato_til),
      alderFra: heltall(rad.alder_fra),
      alderTil: heltall(rad.alder_til),
      prisNok: heltall(rad.pris_nok),
      prisNotat: tom(rad.pris_notat),
      by: tom(rad.by),
      kommune: tom(rad.kommune),
      fylke: tom(rad.fylke),
      // Land står ikke per rad. Påmelding tas bare fra kolonnene, aldri fra notatet.
      land: "NO",
      status,
      notat: tom(rad.notat),
      kildeSjekket: tom(rad.kilde_sjekket_dato),
      lenkestatus: null,
      dod: false,
      pameldingStatus: pameldingStatus(rad.pamelding_status),
      pameldingApner: pameldingApner(rad.pamelding_apner),
      fremhevet: false,
      demo: false,
    };
  });
  leirer.sort((a, b) =>
    a.sesong.localeCompare(b.sesong) ||
    String(a.uke).localeCompare(String(b.uke), "nb") ||
    a.kommune.localeCompare(b.kommune, "nb") ||
    a.id.localeCompare(b.id),
  );
  return leirer;
}

function importerTilbydere() {
  return les("tilbydere-norge-v8.csv")
    .map((rad) => ({
      tilbyder: tom(rad.tilbyder),
      typeTilbyder: tom(rad.type_tilbyder),
      by: tom(rad.by),
      kommune: tom(rad.kommune),
      nettside: tom(rad.nettside),
      antallKursILista: heltall(rad.antall_kurs_i_lista),
      harPameldingOnline: tom(rad["har_påmelding_online"]),
      notat: tom(rad.notat),
    }))
    .sort((a, b) => String(a.tilbyder).localeCompare(String(b.tilbyder), "nb"));
}

function datoEllerNull(verdi) {
  const tekst = tom(verdi);
  if (!tekst || !/^\d{4}-\d{2}-\d{2}$/.test(tekst)) return null;
  return tekst;
}

/** ISO-uke «2026-W40» -> 40. */
function ukeFraIso(verdi) {
  const m = /^\d{4}-W(\d{2})$/.exec(String(verdi ?? "").trim());
  return m ? Number(m[1]) : null;
}

const UAVKLART_ORD = {
  host: "høstferie",
  vinter: "vinterferie",
  paske: "påskeferie",
  siste_skoledag: "siste skoledag",
  forste_skoledag: "første skoledag",
  sommer: "sommerferie",
};

/**
 * Skolerute 2026/27 fra data/kalender/no.csv (skjema v3, én rad per periode).
 * no.csv er master fra 2026-12-14. Kilden er ikke lenger data/kilder/skolerute-2027-alle.csv.
 * Datoer, uker og kilder tas bare fra rader med status «verifisert».
 * Unntak: rader med status «uavklart» beholder datoene sine, og merknaden får «Uavklart avvik»
 * først, slik at lib/pure.mjs (uavklartFor) holder dem ute av tall og lister som før.
 * Fyller ikke inn manglende felt.
 */
function importerSkolerute() {
  const { rader, feil } = parseSkolekalender(readFileSync(path.join(ROT, "data", "kalender", "no.csv"), "utf8"));
  if (feil.length) throw new Error(`no.csv: ${feil.join("; ")}`);
  const perKommune = new Map();
  for (const rad of rader) {
    if (rad.region_niva !== "kommune") continue;
    if (!perKommune.has(rad.region_kode)) perKommune.set(rad.region_kode, []);
    perKommune.get(rad.region_kode).push(rad);
  }
  const brukbar = (rad) => rad && (rad.status === "verifisert" || rad.status === "uavklart") && datoEllerNull(rad.fra) && datoEllerNull(rad.til);
  const finn = (liste, skolear, type) => liste.find((r) => r.skolear === skolear && r.ferie_type === type && brukbar(r)) || null;
  const ferie = (rad, medUke) => (rad ? { uke: medUke ? ukeFraIso(rad.iso_uke_fra) : null, datoFra: datoEllerNull(rad.fra), datoTil: datoEllerNull(rad.til) } : null);
  let rang = 0;
  const rader2 = [];
  for (const [kode, liste] of perKommune) {
    rang += 1;
    const host = finn(liste, "2026/27", "host");
    const vinter = finn(liste, "2026/27", "vinter");
    const paske = finn(liste, "2026/27", "paske");
    const siste = finn(liste, "2026/27", "siste_skoledag");
    const forste = finn(liste, "2027/28", "forste_skoledag");
    const ferier = [host, vinter, paske].filter(Boolean);
    const kilde = ferier.map((r) => tom(r.kilde_url)).find(Boolean) || null;
    if (!ferier.length || !kilde) continue;
    const alle = [host, vinter, paske, siste, forste, ...liste.filter((r) => r.skolear === "2026/27" && r.ferie_type === "sommer")].filter(Boolean);
    const uavklarte = alle.filter((r) => r.status === "uavklart");
    const deler = [];
    for (const r of uavklarte) {
      const m = tom(r.merknad) || "";
      deler.push(/^Uavklart avvik/i.test(m) ? m : `Uavklart avvik (${UAVKLART_ORD[r.ferie_type]}): ${m}`.trim());
    }
    for (const r of [host, vinter, paske]) {
      const m = r && r.status === "verifisert" ? tom(r.merknad) : null;
      if (m && !deler.includes(m)) deler.push(m);
    }
    // Sommer: bare merknadene til siste/første skoledag. Den utledede sommerferie-raden har ingen egen kilde.
    const sommerDeler = [];
    for (const r of [siste, forste]) {
      const m = r && r.status === "verifisert" ? tom(r.merknad) : null;
      if (m && !sommerDeler.some((d) => d.includes(m))) sommerDeler.push(m);
    }
    if (sommerDeler.length) deler.push(`sommer: ${sommerDeler.join(" ")}`);
    const sisteSkole = siste ? datoEllerNull(siste.fra) : null;
    const forsteSkole = forste ? datoEllerNull(forste.fra) : null;
    rader2.push({
      skolear: "2026-2027",
      rang,
      kommune: tom(ferier[0].region),
      kommunenummer: tom(kode),
      fylke: tom(ferier[0].overordnet_region),
      hostferie: ferie(host, true),
      vinterferie: ferie(vinter, true),
      paske: ferie(paske, false),
      sommer:
        sisteSkole || forsteSkole
          ? {
              sisteSkole,
              forsteSkole,
              kildeUrl: sisteSkole ? tom(siste.kilde_url) : null,
              forsteKildeUrl: forsteSkole ? tom(forste.kilde_url) : null,
            }
          : null,
      kildeUrl: kilde,
      kildeType: tom(ferier.find((r) => tom(r.kilde_url) === kilde)?.kilde_type),
      merknad: deler.length ? deler.join(" | ") : null,
    });
  }
  const tell = new Map();
  for (const rad of rader2) {
    const base = slug(rad.kommune);
    tell.set(base, (tell.get(base) || 0) + 1);
  }
  const ut = rader2.map((rad) => {
    const base = slug(rad.kommune);
    const unik = tell.get(base) > 1 ? slug(`${rad.kommune} ${rad.fylke || ""}`) : base;
    return { ...rad, slug: unik };
  });
  const slugs = ut.map((rad) => rad.slug);
  if (new Set(slugs).size !== slugs.length) throw new Error("skolerute: slug er ikke unik");
  return ut;
}

const skolerute = importerSkolerute();
if (process.argv.includes("--bare-skolerute")) {
  skriv("skolerute.json", skolerute);
  console.log(`skolerute: ${skolerute.length} kommuner med datoer`);
  process.exit(0);
}
if (process.argv.includes("--leirer")) {
  console.error("data/leirer.json er Supply v8. kurs-norge-v8.csv fulgte ikke med, så CSV-import skriver ikke over katalogen.");
  process.exit(1);
}
const tilbydere = importerTilbydere();
skriv("tilbydere.json", tilbydere);
skriv("skolerute.json", skolerute);
console.log("data/leirer.json er Supply v8 og ble ikke overskrevet.");
console.log(`importer: ${tilbydere.length} tilbydere, ${skolerute.length} kommuner i skoleruten`);
