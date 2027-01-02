import { normaliserType } from "./typer.mjs";

/**
 * Felles filterlogikk for feriesider og forsidesøk.
 * Avledet alder leses bare fra entydige kilde-, pris- eller notattekster. Datafilene endres ikke.
 */
export function utledAlder(e) {
  const kilder = [e.tittel, e.prisNotat, e.notat].map((v) => String(v || "").replace(/https?:\/\/\S+/g, ""));
  const kandidater = [];

  for (let i = 0; i < kilder.length; i++) {
    const tekst = kilder[i];
    // Deler i setninger, men ikke midt i datoer som 16.02.2026.
    const setninger = tekst.split(/(?<=[.!?])\s+(?=[A-ZÆØÅ])|\n/);
    let iFjor = false;
    for (const setning of setninger) {
      if (/fjorår|fjorårets|tidligere/i.test(setning)) iFjor = true;
      const pris = i === 1;
      for (const m of setning.matchAll(/(?:^|[^\p{L}\d])(?:(?:for\s+)?(?:barn|unge|ungdom)(?:\s+i\s+alderen)?\s+|alder\s*[:=]\s*)(\d{1,2})\s*[–-]\s*(\d{1,2})\s*(?:år|års)(?![\p{L}])/giu)) {
        const fra = Number(m[1]);
        const til = Number(m[2]);
        if (fra > til || til > 19 || iFjor) continue;
        const aldre = [{ fra, til }];
        let prisMedYngre = false;
        if (pris) {
          // Prisgrupper beskriver ofte også yngre barn som slipper inn gratis.
          for (const del of tekst.split(";")) {
            const gratis = del.match(/(?:^|\s)under\s+(\d{1,2})\s*år\s+gratis/i);
            const gratisIntervall = del.match(/^\s*(\d{1,2})\s*[–-]\s*(\d{1,2})\s*år\s+gratis/i);
            if (gratis && Number(gratis[1]) === fra) { aldre[0].fra = 0; prisMedYngre = true; }
            else if (gratisIntervall && Number(gratisIntervall[2]) + 1 === fra) { aldre[0].fra = Number(gratisIntervall[1]); prisMedYngre = true; }
          }
        }
        if (/sommerleiren|vinterleiren/i.test(setning) && /er fra/i.test(setning)) continue;
        kandidater.push({ type: "alder", aldre, kilde: prisMedYngre ? tekst : m[0].replace(/^[^\p{L}\d]+/u, ""), fraPris: prisMedYngre });
      }
      for (const m of setning.matchAll(/(?:^|[^\p{L}])født\s+(?:i\s+)?(20\d{2}|19\d{2})\s*[–-]\s*(20\d{2}|19\d{2})(?!\d)/giu)) {
        const fraF = Number(m[1]);
        const tilF = Number(m[2]);
        if (fraF > tilF) continue;
        kandidater.push({ type: "fodt", fraF, tilF, historisk: iFjor, setning });
      }
    }
  }

  if (!kandidater.length) return null;
  // Flere ulike opplysninger: ikke velg én på egen hånd.
  const unike = new Set(kandidater.map((k) => JSON.stringify(k.type === "fodt" ? [k.type, k.fraF, k.tilF] : [k.type, k.aldre])));
  if (unike.size !== 1) return null;
  const k = kandidater[0];
  if (k.type === "alder") return { aldre: k.aldre, kilde: k.kilde, ...(k.fraPris ? { yngreGratis: true } : {}) };
  if (k.historisk) return null;
  const aar = Number(String(e.datoFra || "").slice(0, 4)) || Number(String(e.sesong || "").match(/(\d{4})$/)?.[1]);
  if (!aar) return null;
  // Et barn født i et gitt år er enten (år - fødselsår - 1) eller (år - fødselsår), avhengig av bursdagen.
  const fra = Math.max(0, aar - k.tilF - 1);
  const til = aar - k.fraF;
  return { aldre: [{ fra, til }], fodtFra: k.fraF, fodtTil: k.tilF, aar, kilde: "født " + k.fraF + "–" + k.tilF };
}

export function avledetAlderTekst(info, locale) {
  if (!info) return null;
  const t = (nb, sv, en, de) => (locale === "de" ? (de ?? en) : locale === "sv" ? sv : locale === "en" ? en : nb);
  if (info.fodtFra) {
    const r = info.aldre[0];
    return t(
      "Født " + info.fodtFra + "–" + info.fodtTil + " (ca. " + r.fra + "–" + r.til + " år i " + info.aar + "; usikkert, sjekk hos arrangøren)",
      "Födda " + info.fodtFra + "–" + info.fodtTil + " (ca. " + r.fra + "–" + r.til + " år " + info.aar + "; osäkert, kolla hos arrangören)",
      "Born " + info.fodtFra + "–" + info.fodtTil + " (about " + r.fra + "–" + r.til + " in " + info.aar + "; uncertain, check with the organiser)",
    );
  }
  const r = info.aldre[0];
  if (info.yngreGratis) {
    return t(
      "Til og med " + r.til + " år (yngre barn gratis ifølge prisinfo)",
      "Till och med " + r.til + " år (yngre barn gratis enligt prisinfo)",
      "Up to age " + r.til + " (younger children free according to price info)",
    );
  }
  return t(
    r.fra + "–" + r.til + " år (fra beskrivelsen)",
    r.fra + "–" + r.til + " år (från beskrivningen)",
    "Ages " + r.fra + "–" + r.til + " (from the description)",
  );
}

function iOmrade(r, a) {
  if (r.fra == null && r.til == null) return false;
  if (r.fra != null && a < r.fra) return false;
  if (r.til != null && a > r.til) return false;
  return true;
}

/** "treff", "ukjent" eller "nei". */
export function alderStatus(c, alder) {
  if (!alder) return "treff";
  const a = Number(alder);
  const aldre = c.aldreFilter || c.aldre || [];
  if (aldre.some((r) => iOmrade(r, a))) return "treff";
  if (!aldre.length || aldre.some((r) => r.fra == null && r.til == null)) return "ukjent";
  return "nei";
}

export function tilbudOrd(n, locale) {
  if (locale === "de") return n === 1 ? "Angebot" : "Angebote";
  if (locale === "sv") return n === 1 ? "erbjudande" : "erbjudanden";
  if (locale === "en") return n === 1 ? "listing" : "listings";
  return "tilbud";
}

export function utenAlderTekst(n, locale) {
  if (locale === "de") return n + " ohne Altersangabe";
  if (locale === "sv") return n + " utan angiven ålder";
  if (locale === "en") return n + " without a specified age";
  return n + " uten oppgitt alder";
}

export function alderMerking(locale) {
  return locale === "de"
    ? "Alter nicht angegeben, beim Veranstalter prüfen"
    : locale === "sv"
    ? "Ålder inte angiven, kolla hos arrangören"
    : locale === "en"
      ? "Age not specified, check with the organiser"
      : "Alder ikke oppgitt, sjekk hos arrangøren";
}

export function alderHjelp(locale) {
  return locale === "de"
    ? "Zeigt Angebote für das Alter des Kindes. Angebote ohne Altersangabe erscheinen danach."
    : locale === "sv"
    ? "Visar erbjudanden för barnets ålder. Erbjudanden utan angiven ålder visas efteråt."
    : locale === "en"
      ? "Shows listings for your child's age. Listings without a specified age appear afterwards."
      : "Viser tilbud som passer for barnets alder. Tilbud uten oppgitt alder vises etterpå.";
}

/** Kompakt tall ved filtervalg. Bekreftede treff og ukjent alder holdes adskilt. */
export function fasettTekst(f, locale = "nb") {
  if (!f.ukjent) return "(" + f.kjent + ")";
  const uten = locale === "de" ? "ohne Altersangabe" : locale === "sv" ? "utan ålder" : locale === "en" ? "no age given" : "uten alder";
  if (!f.kjent) return "(" + f.ukjent + " " + uten + ")";
  return "(" + f.kjent + " + " + f.ukjent + " " + uten + ")";
}

/** Felles uker for forsiden og feriesidene: bekreftede uker og forventede uker fra fjoråret. */
export function filterUker(c) {
  const sett = new Set();
  for (const n of c.uker || []) {
    const u = Number(String(n).split("-")[1]);
    if (Number.isInteger(u)) sett.add(u);
  }
  for (const n of c.fjoraarsUker || []) {
    if (Number.isInteger(n)) sett.add(n);
  }
  return [...sett];
}

export function passerUke(c, uke) {
  if (!uke) return true;
  return filterUker(c).includes(Number(uke));
}

export function erForventetUke(c, uke) {
  const u = Number(uke);
  if (!c.fjoraarsUker?.includes(u)) return false;
  return !(c.uker || []).some((n) => Number(String(n).split("-")[1]) === u);
}

export function iSesong(c, navn) {
  return (c.sesonger || []).some((s) => s.startsWith(navn)) || String(c.sesong || "").startsWith(navn);
}

/**
 * Velg ferieside for et ukesøk. Hvis uka finnes i flere sesonger, eller noen treff
 * mangler på feriesiden, beholdes søket på forsiden slik at alle treff vises.
 */
export function maalForUke(leirer, kommune, uke, alder, sesonger) {
  const alle = leirer.filter((c) =>
    (!kommune || c.kommuneSlug === kommune) &&
    passerUke(c, uke) &&
    alderStatus(c, alder) !== "nei"
  );
  let relevante = alle;
  if (!relevante.length) relevante = leirer.filter((c) => passerUke(c, uke));
  const u = Number(uke);
  const treffSesonger = sesonger.filter((s) => s.antall > 0 && relevante.some((c) => iSesong(c, s.navn)));
  if (relevante.length === 0) {
    // Ingen registrerte tilbud i det hele tatt: bruk vanlig årstidsfordeling.
    const navn = u >= 5 && u <= 10 ? "vinter" : u >= 11 && u <= 16 ? "paske" : u >= 23 && u <= 35 ? "sommer" : u >= 40 && u <= 44 ? "host" : "";
    const s = sesonger.find((x) => x.navn === navn && x.antall >= 1);
    return { href: s?.href || null, sesonger: s ? [s.navn] : [] };
  }
  if (treffSesonger.length === 1) {
    const s = treffSesonger[0];
    if (relevante.every((c) => iSesong(c, s.navn))) return { href: s.href, sesonger: [s.navn] };
  }
  return { href: null, sesonger: treffSesonger.map((s) => s.navn) };
}

/** Filter på liste-/feriesider. ignorer brukes til å telle treff for ett filter uten å bruke det samme filteret. */
export function passerFilter(c, f, ignorer = "") {
  if (ignorer !== "kommune" && f.kommune && c.kommuneSlug !== f.kommune) return false;
  if (ignorer !== "uke" && f.uke) {
    if (!passerUke(c, f.uke)) return false;
  }
  if (ignorer !== "alder" && f.alder && alderStatus(c, f.alder) === "nei") return false;
  if (ignorer !== "type" && f.typer.length) {
    if (c._typer) {
      // Gamle delte verdier beholder også sine opprinnelige treff.
      const treff = f.typer.some((t) =>
        c._typer.includes(normaliserType(t)) || t === c.typeSlug || t === c._gruppe
      );
      if (!treff) return false;
    } else if (!f.typer.includes(c._gruppe || c.typeSlug) && !f.typer.includes(c.typeSlug)) return false;
  }
  if (ignorer !== "apen" && f.apen && !(c._apen ?? (c.pameldingStatus === "apen" && c.status !== "forventet"))) return false;
  return true;
}


export function fjernFiltre(f, nokler) {
  const ny = { ...f, typer: [...f.typer] };
  for (const k of nokler) {
    if (k === "typer") ny.typer = [];
    else if (k === "apen") ny.apen = false;
    else ny[k] = "";
  }
  return ny;
}

function kombinasjoner(liste, n, start = 0) {
  if (n === 0) return [[]];
  const ut = [];
  for (let i = start; i <= liste.length - n; i++) {
    for (const rest of kombinasjoner(liste, n - 1, i + 1)) ut.push([liste[i], ...rest]);
  }
  return ut;
}

/**
 * W-018: forslag som faktisk gir treff.
 * Først fjerning av ett filter. Hvis ingen hjelper, fjernes flere filtre samtidig,
 * med forrang for å beholde valgt kommune.
 */
export function tomForslag(leirer, f, passer = passerFilter) {
  const aktive = [];
  if (f.kommune) aktive.push("kommune");
  if (f.uke) aktive.push("uke");
  if (f.alder) aktive.push("alder");
  if (f.typer?.length) aktive.push("typer");
  if (f.apen) aktive.push("apen");

  const lag = (fjernet, ny) => {
    const ut = leirer.filter((c) => passer(c, ny));
    let ukjent = 0;
    if (ny.alder) for (const c of ut) if (alderStatus(c, ny.alder) === "ukjent") ukjent++;
    return { fjernet, f: ny, kjent: ut.length - ukjent, ukjent, antall: ut.length };
  };

  const samle = (beholdKommune) => {
    for (let n = 2; n <= aktive.length; n++) {
      const forslag = [];
      for (const kombo of kombinasjoner(aktive, n)) {
        if (beholdKommune && kombo.includes("kommune")) continue;
        const ny = fjernFiltre(f, kombo);
        const basis = lag(kombo, ny);
        if (!basis.antall) continue;
        if (kombo.includes("uke")) {
          const uker = [...new Set(leirer.filter((c) => passer(c, ny)).flatMap((c) => filterUker(c)))];
          uker.sort((a, b) => Math.abs(a - Number(f.uke)) - Math.abs(b - Number(f.uke)) || a - b);
          if (uker.length) {
            // Vis den nærmeste uka som gir treff i stedet for hele sesongen.
            const alternativ = lag(kombo, { ...ny, uke: String(uker[0]) });
            if (alternativ.antall) {
              forslag.push(alternativ);
              continue;
            }
          }
        }
        forslag.push(basis);
      }
      if (forslag.length) return forslag;
    }
    return [];
  };

  const enkle = [];
  for (const k of aktive) {
    const forslag = lag([k], fjernFiltre(f, [k]));
    if (forslag.antall > 0) enkle.push(forslag);
  }

  if (enkle.length) {
    // Hvis den eneste enkle løsningen er å forlate kommunen, vis også nærmeste treff i kommunen.
    if (f.kommune && enkle.every((v) => v.fjernet.includes("kommune"))) {
      return [...samle(true).slice(0, 3), ...enkle];
    }
    return enkle;
  }

  const lokale = f.kommune ? samle(true) : [];
  const alle = lokale.length ? lokale : samle(false);

  // Ta bare med unike filtertilstander.
  const sett = new Set();
  return alle.filter((v) => {
    const key = JSON.stringify(v.f);
    if (sett.has(key)) return false;
    sett.add(key);
    return true;
  }).slice(0, 4);
}
