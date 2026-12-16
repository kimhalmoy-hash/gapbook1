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
 * Når PR #69 er merget, kommer /se/vastra-gotaland/ og /se/sodermanland/ inn her (Idees GO 16.12.2026 kl. 21:03).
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
];

/**
 * Tilbakeholdte hubber: står som indeks i tilbudSider (forventet-lista i tests/bolge.test.mjs),
 * men er ikke i HUBB_PLAN og skal være «noindex, follow» og ikke i sitemap.
 * Idees beslutning 16.12.2026 kl. 21:09: disse 17 forblir noindex live.
 */
export const TILBAKEHOLDTE_HUBBER = [
  "/se/stockholm/", // #28, case (b): hubberSomSlippes slipper bare landshubber og GB-nasjoner
  "/de/nordrhein-westfalen/", // #28, case (b)
  "/at/niederoesterreich/", // #28, case (b)
  "/se/ostergotland/", // #34, Idee GO 04.12, tilfelle b
  "/se/dalarna/", // #37, Idee GO 05.12, tilfelle b
  "/de/bayern/", // #37, Idee GO 05.12, tilfelle b
  "/de/baden-wuerttemberg/", // #42, Idee GO 08.12, tilfelle b
  "/de/hessen/", // #42, Idee GO 08.12, tilfelle b
  "/se/jonkoping/", // #46, Idee GO, tilfelle b
  "/de/mecklenburg-vorpommern/", // #48, Idee GO 09.12, tilfelle b
  "/de/schleswig-holstein/", // #48, Idee GO 09.12, tilfelle b
  "/de/niedersachsen/", // #52, case b, Idee GO 10.12
  "/at/steiermark/", // #52, case b, Idee GO 10.12
  "/at/salzburg/", // #55, case b
  "/at/tirol/", // #55, case b
  "/de/rheinland-pfalz/", // #60, case b, Idee GO 13.12
  "/at/wien/", // #61, case b, GO Idee 14.12; for tynn ennå, vurderes på nytt
];

/**
 * Hubber som venter på HUBB_PLAN-endringen i PR #69 (Idees GO 16.12.2026 kl. 11:41 og 21:03).
 * På main er de noindex. Etter at #69 er merget, flyttes de til INDEKSERBARE_HUBBER.
 */
export const VENTER_PA_HUBB_PLAN = ["/se/vastra-gotaland/", "/se/sodermanland/"];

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
  for (const p of [...indeks, ...tilbakeholdt, ...VENTER_PA_HUBB_PLAN]) {
    if (!hubber.includes(p)) feil.push(`${p}: ikke en hub i tilbudSider`);
  }
  for (const p of VENTER_PA_HUBB_PLAN) {
    if (indeks.has(p) || tilbakeholdt.has(p)) feil.push(`${p}: står i to lister`);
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
  for (const p of VENTER_PA_HUBB_PLAN) sjekk(p, false);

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
