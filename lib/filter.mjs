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
  const t = (nb, sv, en) => (locale === "sv" ? sv : locale === "en" ? en : nb);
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
  if (locale === "sv") return n === 1 ? "erbjudande" : "erbjudanden";
  if (locale === "en") return n === 1 ? "listing" : "listings";
  return "tilbud";
}

export function utenAlderTekst(n, locale) {
  if (locale === "sv") return n + " utan angiven ålder";
  if (locale === "en") return n + " without a specified age";
  return n + " uten oppgitt alder";
}

export function alderMerking(locale) {
  return locale === "sv"
    ? "Ålder inte angiven, kolla hos arrangören"
    : locale === "en"
      ? "Age not specified, check with the organiser"
      : "Alder ikke oppgitt, sjekk hos arrangøren";
}

export function alderHjelp(locale) {
  return locale === "sv"
    ? "Visar erbjudanden för barnets ålder. Erbjudanden utan angiven ålder visas efteråt."
    : locale === "en"
      ? "Shows listings for your child's age. Listings without a specified age appear afterwards."
      : "Viser tilbud som passer for barnets alder. Tilbud uten oppgitt alder vises etterpå.";
}

/** Kompakt tall ved filtervalg. Bekreftede treff og ukjent alder holdes adskilt. */
export function fasettTekst(f) {
  return "(" + f.kjent + (f.ukjent ? " + " + f.ukjent : "") + ")";
}

/** Filter på liste-/feriesider. ignorer brukes til å telle treff for ett filter uten å bruke det samme filteret. */
export function passerFilter(c, f, ignorer = "") {
  if (ignorer !== "kommune" && f.kommune && c.kommuneSlug !== f.kommune) return false;
  if (ignorer !== "uke" && f.uke) {
    const u = Number(f.uke);
    if (!c.uker.some((n) => Number(n.split("-")[1]) === u) && !c.fjoraarsUker?.includes(u)) return false;
  }
  if (ignorer !== "alder" && f.alder && alderStatus(c, f.alder) === "nei") return false;
  if (ignorer !== "type" && f.typer.length) {
    if (!f.typer.includes(c._gruppe || c.typeSlug) && !f.typer.includes(c.typeSlug)) return false;
  }
  if (ignorer !== "apen" && f.apen && !(c._apen ?? (c.pameldingStatus === "apen" && c.status !== "forventet"))) return false;
  return true;
}
