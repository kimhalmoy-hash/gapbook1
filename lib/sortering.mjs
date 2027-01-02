/** Kronologisk sortering av tilbud etter ISO-år og uke (W-024). */
import { campUker, sistISesong, isoUke, leggTilDager, parseUkeNokkel, sesongDeler, ukeListe, ukeMandag, ukeNokkel } from "./pure.mjs";

/** Uker slik de vises på kortet. Forventede uker fra fjoråret gjelder sesongåret. */
export function sorterUkerFor(medlemmer) {
  const ut = new Set();
  for (const e of medlemmer) {
    const del = sesongDeler(e.sesong);
    const tall = ukeListe(e.uke);
    if (del && tall.length) {
      let forrige = null;
      for (const nr of tall) {
        let aar = del.aar;
        // Et tilbud ved nyttår kan ha en annen ISO-år enn kalenderåret.
        const datoer = [e.datoFra, e.datoTil].filter((d) => typeof d === "string" && d);
        if (e.status !== "forventet" || !e.sesong.startsWith("sommer")) {
          const treff = datoer.map((d) => isoUke(d)).filter((x) => x.uke === nr);
          if (treff.length && !treff.some((x) => x.aar === aar)) aar = treff[0].aar;
        }
        if (forrige && nr < forrige.nr && forrige.nr >= 50 && nr <= 5) aar = Math.max(aar, forrige.aar + 1);
        forrige = { aar, nr };
        ut.add(ukeNokkel(aar, nr));
      }
    } else {
      for (const n of campUker(e)) ut.add(n);
      if (!e.datoFra && !del) continue;
    }
  }
  return [...ut].sort();
}

function kandidater(c) {
  if (c.sorterUker) return c.sorterUker;
  const ut = new Set(c.uker || []);
  const del = sesongDeler(c.sesong);
  for (const nr of c.fjoraarsUker || []) ut.add(ukeNokkel(del?.aar ?? 2027, nr));
  if (!ut.size && c.datoFra) {
    const iso = isoUke(c.datoFra);
    ut.add(ukeNokkel(iso.aar, iso.uke));
  }
  return [...ut].sort();
}

/**
 * Velg første kommende uke. Gåtte uker legges etter kommende uker.
 * Med et valgt ukefilter brukes den valgte uka.
 */
export function sorteringsPlass(c, iDag, valgtUke = "") {
  let alle = kandidater(c);
  if (valgtUke) {
    const valgt = alle.filter((n) => parseUkeNokkel(n)?.uke === Number(valgtUke));
    if (valgt.length) alle = valgt;
    else {
      const fraFilter = kandidater({ ...c, sorterUker: undefined }).filter((n) => parseUkeNokkel(n)?.uke === Number(valgtUke));
      if (fraFilter.length) alle = fraFilter;
    }
  }
  if (!alle.length) return { gruppe: 2, nokkel: "9999-99" };
  const naa = iDag ? isoUke(iDag) : null;
  const gjeldende = naa ? ukeNokkel(naa.aar, naa.uke) : "";
  const kommende = alle.find((n) => !iDag || n >= gjeldende);
  if (kommende) return { gruppe: 0, nokkel: kommende };
  // Et pågående tilbud kan fortsatt være synlig etter sin første uke.
  if (c.datoFra && c.datoFra <= iDag && c.uker?.some((n) => n >= gjeldende)) {
    return { gruppe: 0, nokkel: c.uker.find((n) => n >= gjeldende) };
  }
  return { gruppe: 1, nokkel: alle[alle.length - 1] };
}

export function erBekreftetUke(c) {
  return c.status !== "forventet" && !c.fjoraarsUker?.length;
}

export function sorterEtterUke(liste, iDag, valgtUke = "", sprak = "nb") {
  const plasser = new Map();
  for (const c of liste) plasser.set(c, sorteringsPlass(c, iDag, valgtUke));
  const sortert = [...liste].sort((a, b) => {
    const pa = plasser.get(a), pb = plasser.get(b);
    if (pa.gruppe !== pb.gruppe) return pa.gruppe - pb.gruppe;
    if (pa.nokkel !== pb.nokkel) return pa.nokkel < pb.nokkel ? -1 : 1;
    const ba = erBekreftetUke(a) ? 0 : 1;
    const bb = erBekreftetUke(b) ? 0 : 1;
    if (ba !== bb) return ba - bb;
    return String(a.tittel || "").localeCompare(String(b.tittel || ""), sprak) || String(a.id || "").localeCompare(String(b.id || ""));
  });
  return sistISesong(sortert, (c) => c.status === "forventet" && plasser.get(c).gruppe === 2, (rest, indeks) => {
    // Ikke del en sammenhengende ukeoverskrift i to.
    const p = plasser.get(rest[indeks]);
    let i = indeks;
    while (i + 1 < rest.length) {
      const n = plasser.get(rest[i + 1]);
      if (n.gruppe !== p.gruppe || n.nokkel !== p.nokkel) break;
      i++;
    }
    return i;
  });
}

/** Brukes til overskriftene: hver sammenhengende gruppe får én overskrift. */
export function ukeGruppe(c, iDag, valgtUke = "") {
  const p = sorteringsPlass(c, iDag, valgtUke);
  return p.gruppe + ":" + p.nokkel;
}

export function ukeSlutt(nokkel) {
  const p = parseUkeNokkel(nokkel);
  return p ? leggTilDager(ukeMandag(p.aar, p.uke), 6) : null;
}
