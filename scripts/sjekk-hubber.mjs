/**
 * Sjekker hub-robots i den bygde HTML-en (out/) og sitemapet mot forventningene under.
 * Lagt til etter Idees beslutning 16.12.2026 kl. 21:09, slik at et avvik som i #68
 * (hub i forventet-lista, men noindex i bygget) blir fanget.
 *
 * Kjøres fra tests/bolge.test.mjs (når out/ finnes) og fra scripts/sjekk-eksport.mjs (siste steg i npm run build).
 *
 *   node scripts/sjekk-hubber.mjs [--mappe out]
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { tilbudSider } from "../lib/bolge-ruter.mjs";

const ROT = path.resolve(import.meta.dirname, "..");

/**
 * Hubber som skal være indekserbare: robots «index, follow» i bygget og med i sitemap.xml.
 * Skal speile HUBB_PLAN i lib/kalender-land.mjs nøyaktig (Idees beslutning 16.12.2026 kl. 21:09, gruppe B og C).
 * #69 (etter Idees beslutning 16.12.2026 kl. 21:22) legger bare inn regelkommentaren, så lista er lik før og etter #69.
 */
export const INDEKSERBARE_HUBBER = [
  "/se/",
  "/de/",
  "/at/",
  "/ie/",
  "/gb/",
  "/gb/england/",
  "/gb/scotland/",
  "/gb/wales/",
  "/gb/northern-ireland/",
  // Sluppet etter Idees beslutning 16.12.2026 kl. 21:22 (regel: arrangører >= 8, rader >= 30, verifiserte >= 20)
  "/se/stockholm/", // 19 arrangører, 49 rader, 37 verifiserte
  "/se/ostergotland/", // 8, 42, 35
  "/de/nordrhein-westfalen/", // 15, 57, 45
  "/de/baden-wuerttemberg/", // 12, 43, 31
  "/at/niederoesterreich/", // 15, 71, 42
  "/at/steiermark/", // 9, 30, 24
  "/at/wien/", // 10, 38, 34
  // Sluppet etter Idees GO 17.12.2026 kl. 11:48 (samme regel)
  "/at/oberoesterreich/", // 10 arrangører, 35 rader, 34 verifiserte
  "/ie/dublin/", // 11, 90, 48
  "/ie/galway/", // 8, 33, 20
  // Sluppet etter GO fra Idee 25.12.2026 kl. 10:46 (samme regel)
  "/at/salzburg/", // 8 arrangører, 31 rader, 24 verifiserte
  // Sluppet etter GO fra Idee 25.12.2026 kl. 20:46 (samme regel)
  "/se/vastra-gotaland/", // 10 tilbydere, 52 rader, 33 verifiserte
  // Sluppet etter GO fra Idee for kveldspubliseringen 28.12.2026 kl. 20:30 (samme regel)
  "/ie/cork/", // 12 arrangører, 37 rader, 20 verifiserte
];

/**
 * Tilbakeholdte hubber: står som indeks i tilbudSider (forventet-lista i tests/bolge.test.mjs),
 * men er ikke i HUBB_PLAN og skal være «noindex, follow» og ikke i sitemap.
 * Idees beslutning 16.12.2026 kl. 21:09: disse 17 forblir noindex live.
 * /se/vastra-gotaland/ og /se/sodermanland/ er lagt til etter Idees beslutning 16.12.2026 kl. 21:22 (under terskel).
 */
export const TILBAKEHOLDTE_HUBBER = [
  "/se/dalarna/", // #37, Idee GO 05.12, tilfelle b
  "/de/bayern/", // #37, Idee GO 05.12, tilfelle b
  "/de/hessen/", // #42, Idee GO 08.12, tilfelle b
  "/se/jonkoping/", // #46, Idee GO, tilfelle b
  "/de/mecklenburg-vorpommern/", // #48, Idee GO 09.12, tilfelle b
  "/de/schleswig-holstein/", // #48, Idee GO 09.12, tilfelle b
  "/de/niedersachsen/", // #52, case b, Idee GO 10.12
  "/at/tirol/", // #55, case b
  "/de/rheinland-pfalz/", // #60, case b, Idee GO 13.12
  "/se/sodermanland/", // under terskel (Idee 16.12): 4 arrangører, 15 rader, 12 verifiserte
];

function robots(fil) {
  const m = readFileSync(fil, "utf8").match(/<meta name="robots" content="([^"]*)"/);
  return m ? m[1].trim() : null;
}

/** Returnerer liste med feilmeldinger (tom = OK). */
export function sjekkHubber(mappe = path.join(ROT, "out"), leirer = null) {
  const feil = [];
  const sitemapFil = path.join(mappe, "sitemap.xml");
  if (!existsSync(sitemapFil)) return [`${sitemapFil} finnes ikke. Kjør npm run build først.`];
  const iSitemap = new Set(
    [...readFileSync(sitemapFil, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname),
  );
  const data = leirer ?? JSON.parse(readFileSync(path.join(ROT, "data", "leirer-global.json"), "utf8"));
  const hubber = tilbudSider(data).filter((s) => s.slag === "hub").map((s) => s.path);

  const indeks = new Set(INDEKSERBARE_HUBBER);
  const tilbakeholdt = new Set(TILBAKEHOLDTE_HUBBER);
  for (const p of indeks) if (tilbakeholdt.has(p)) feil.push(`${p}: står både som indekserbar og tilbakeholdt`);
  for (const p of [...indeks, ...tilbakeholdt]) {
    if (!hubber.includes(p)) feil.push(`${p}: ikke en hub i tilbudSider`);
  }

  const sjekk = (p, skalVaereIndeks) => {
    const fil = path.join(mappe, p, "index.html");
    if (!existsSync(fil)) {
      feil.push(`${p}: mangler i bygget (${fil})`);
      return;
    }
    const r = robots(fil);
    const erIndeks = r !== null && /^index\b/.test(r);
    if (skalVaereIndeks && !erIndeks) feil.push(`${p}: skal være index, bygget har robots «${r}»`);
    if (!skalVaereIndeks && erIndeks) feil.push(`${p}: skal være noindex, bygget har robots «${r}»`);
    if (!skalVaereIndeks && r === null) feil.push(`${p}: mangler robots-meta`);
    if (skalVaereIndeks && !iSitemap.has(p)) feil.push(`${p}: skal være index, men står ikke i sitemap.xml`);
    if (!skalVaereIndeks && iSitemap.has(p)) feil.push(`${p}: skal være noindex, men står i sitemap.xml`);
  };

  for (const p of INDEKSERBARE_HUBBER) sjekk(p, true);
  for (const p of TILBAKEHOLDTE_HUBBER) sjekk(p, false);

  // Alle andre hubber: de som faktisk er index i bygget må stå i INDEKSERBARE_HUBBER, og omvendt.
  for (const p of hubber) {
    const fil = path.join(mappe, p, "index.html");
    if (!existsSync(fil)) continue;
    const r = robots(fil);
    const erIndeks = r !== null && /^index\b/.test(r);
    if (erIndeks && !indeks.has(p)) feil.push(`${p}: er index i bygget, men står ikke i lista over indekserbare hubber`);
    if (!erIndeks && indeks.has(p)) feil.push(`${p}: står som indekserbar hub, men er ikke index i bygget`);
    if (erIndeks !== iSitemap.has(p) && (erIndeks || iSitemap.has(p))) {
      feil.push(`${p}: robots «${r}» og sitemap stemmer ikke overens`);
    }
  }
  return [...new Set(feil)];
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const i = process.argv.indexOf("--mappe");
  const mappe = path.resolve(ROT, i >= 0 ? process.argv[i + 1] : "out");
  const feil = sjekkHubber(mappe);
  for (const f of feil) console.error("sjekk-hubber: " + f);
  console.log(feil.length ? `sjekk-hubber: ${feil.length} feil` : "sjekk-hubber: OK");
  process.exit(feil.length ? 1 : 0);
}
