import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { sesongDeler, sommerSideUker, sommerPeriode } from "../lib/pure.mjs";
import { slugKollisjoner, tilbudSider } from "../lib/bolge-ruter.mjs";
import { SEARCH_CONSOLE_VERIFISERT, UKES_KVOTE, gbUke1, slippKoe, tellGrupper } from "../lib/terskel.mjs";
import { tyskErDu as du } from "../lib/sidetekst.mjs";
import { stedSlug as sted } from "../lib/slug-tabell.mjs";
import { existsSync } from "node:fs";
import { sjekkHubber, INDEKSERBARE_HUBBER, TILBAKEHOLDTE_HUBBER } from "../scripts/sjekk-hubber.mjs";

const leirer = JSON.parse(readFileSync(new URL("../data/leirer-global.json", import.meta.url), "utf8"));
const puljer = JSON.parse(readFileSync(new URL("../data/gb-puljer.json", import.meta.url), "utf8"));
const skolerute = JSON.parse(readFileSync(new URL("../data/skolerute.json", import.meta.url), "utf8"));

function gyldigIsoDato(verdi) {
  if (typeof verdi !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(verdi)) return false;
  const dato = new Date(`${verdi}T00:00:00Z`);
  return !Number.isNaN(dato.getTime()) && dato.toISOString().slice(0, 10) === verdi;
}

test("halvterm2027 er en gyldig sesong", () => {
  assert.deepEqual(sesongDeler("halvterm2027"), { navn: "halvterm", aar: 2027 });
  assert.equal(sesongDeler("vinter2027").navn, "vinter");
  const rader = leirer.filter((rad) => rad.sesong === "halvterm2027");
  assert.ok(rader.length >= 3, `forventet minst 3 halvterm2027-rader, fikk ${rader.length}`);
  for (const rad of rader) {
    assert.equal(gyldigIsoDato(rad.datoFra), true, `${rad.id}: ugyldig datoFra`);
    assert.equal(gyldigIsoDato(rad.datoTil), true, `${rad.id}: ugyldig datoTil`);
    assert.ok(rad.datoFra <= rad.datoTil, `${rad.id}: datoFra er etter datoTil`);
    assert.equal(rad.datoFra.startsWith("2027-"), true, `${rad.id}: datoFra er ikke i 2027`);
    assert.equal(rad.datoTil.startsWith("2027-"), true, `${rad.id}: datoTil er ikke i 2027`);
    const kilde = rad.url;
    assert.equal(typeof kilde, "string", `${rad.id}: mangler kilde-URL`);
    assert.ok(kilde.trim() !== "", `${rad.id}: tom kilde-URL`);
    assert.ok(kilde.startsWith("https://") || kilde.startsWith("http://"), `${rad.id}: kilde-URL må starte med http:// eller https://`);
  }
});

test("jul2027 er en gyldig sesong", () => {
  assert.deepEqual(sesongDeler("jul2027"), { navn: "jul", aar: 2027 });
  assert.equal(sesongDeler("halvterm2027").navn, "halvterm");
  const rader = leirer.filter((rad) => rad.sesong === "jul2027");
  assert.ok(rader.length >= 1, `forventet minst 1 jul2027-rad, fikk ${rader.length}`);
  for (const rad of rader) {
    assert.equal(gyldigIsoDato(rad.datoFra), true, `${rad.id}: ugyldig datoFra`);
    assert.equal(gyldigIsoDato(rad.datoTil), true, `${rad.id}: ugyldig datoTil`);
    assert.ok(rad.datoFra <= rad.datoTil, `${rad.id}: datoFra er etter datoTil`);
    assert.equal(rad.datoFra.startsWith("2027-"), true, `${rad.id}: datoFra er ikke i 2027`);
    assert.equal(rad.datoTil.startsWith("2027-"), true, `${rad.id}: datoTil er ikke i 2027`);
    const kilde = rad.url;
    assert.equal(typeof kilde, "string", `${rad.id}: mangler kilde-URL`);
    assert.ok(kilde.trim() !== "", `${rad.id}: tom kilde-URL`);
    assert.ok(kilde.startsWith("https://") || kilde.startsWith("http://"), `${rad.id}: kilde-URL må starte med http:// eller https://`);
  }
});

test("bølge 1-ruter har data, og Irland er over gruppeterskelen", () => {
  const sider = tilbudSider(leirer);
  assert.equal(slugKollisjoner(sider).length, 0);
  assert.ok(sider.some((side) => side.path === "/ie/dublin/"));
  assert.ok(sider.some((side) => side.path === "/ie/dublin/dublin-city/"));
  assert.ok(sider.some((side) => side.path === "/ie/dublin/blackrock/"));
  assert.ok(sider.some((side) => side.path === "/ie/cork/cork/"));
  assert.ok(sider.some((side) => side.path === "/ie/louth/louth/"));
  assert.ok(sider.some((side) => side.path === "/ie/limerick/limerick/"));
  assert.ok(sider.some((side) => side.path === "/de/berlin/berlin/sport/"));
  assert.ok(sider.some((side) => side.path === "/gb/england/sutton/may-half-term/"));
  assert.equal(sider.some((side) => side.path.includes("/school-holidays/")), false);
  // tilbudSider setter ikke indeks på IE-hubben (kalendere=0 der). /ie/ får indeks via hubberSomSlippes i katalog.
  // Uten GSC forblir by-, ferie- og kategorisider noindex.
  assert.equal(sider.some((side) => side.land === "IE" && side.indeks), false);
  assert.ok(tellGrupper(leirer.filter((rad) => rad.land === "IE")) >= 10);
  const berlin = sider.find((side) => side.path === "/de/berlin/berlin/sport/");
  assert.ok(berlin.antall >= 3);
  assert.equal(berlin.indeks, false);
  assert.equal(SEARCH_CONSOLE_VERIFISERT, false);
  assert.deepEqual(
    sider.filter((side) => side.indeks).map((side) => side.path),
    ["/se/stockholm/", "/se/vastra-gotaland/", "/se/sodermanland/", "/se/dalarna/", "/se/ostergotland/", "/se/jonkoping/", "/de/nordrhein-westfalen/", "/de/bayern/", "/de/baden-wuerttemberg/", "/de/hessen/", "/de/niedersachsen/", "/de/rheinland-pfalz/", "/de/mecklenburg-vorpommern/", "/de/schleswig-holstein/", "/at/wien/", "/at/salzburg/", "/at/steiermark/", "/at/tirol/", "/at/niederoesterreich/", "/gb/england/", "/gb/scotland/", "/gb/northern-ireland/", "/gb/wales/"],
  );
});

test("dublin-city er byen, ikke et postdistrikt", () => {
  assert.equal(sted({ land: "IE", region: "IE-D", by: "Dublin", kommune: "Dublin" }), "dublin-city");
  assert.equal(sted({ land: "IE", region: "IE-D", by: "Blackrock", kommune: "Dún Laoghaire-Rathdown" }), "blackrock");
});

test("GB-køen slipper 150 i pulje 1 og hopper over uverifiserte", () => {
  const plan = gbUke1(puljer);
  const slipp = slippKoe(plan);
  assert.equal(slipp.ute.length, UKES_KVOTE);
  assert.equal(slipp.ute.filter((side) => side.slag === "kalender" || side.slag === "hub").length, UKES_KVOTE);
  assert.equal(slipp.venter[0].path, "/gb/england/thurrock/school-holidays/");
  const utenGsc = slippKoe([
    { slag: "kategori", path: "/de/berlin/berlin/sport/", antall: 9, verifisert: true, land: "DE" },
    { slag: "kalender", path: "/de/bayern/schulferien/", offisiell: true, perioder: 2, verifisert: true, land: "DE" },
  ]);
  assert.deepEqual(utenGsc.ute.map((side) => side.path), ["/de/bayern/schulferien/"]);
});

test("tyske tekster bruker du", () => {
  assert.equal(du(), true);
});

test("sommeruke 24 får side, men ukelisten for teksten er uendret", () => {
  const oslo = skolerute.find((rad) => rad.kommune === "Oslo");
  assert.deepEqual(sommerPeriode(oslo).uker, [25, 26, 27, 28, 29, 30, 31, 32]);
  assert.equal(sommerSideUker(oslo).includes(24), true);
  assert.ok(sommerSideUker(oslo).includes(25));
});

// Idees beslutning 16.12.2026 kl. 21:09: hub-robots i den bygde HTML-en og sitemapet skal sjekkes, ikke bare tilbudSider,
// slik at et avvik som i #68 (hub i forventet-lista, men noindex i bygget) blir fanget.
// Lista over indekserbare hubber speiler HUBB_PLAN; de 17 tilbakeholdte hubbene skal være noindex.
// npm run build kjører samme sjekk i sjekk-eksport, så den kjøres alltid ved bygg.
test(
  "hub-robots i bygget og sitemap stemmer med indekserbare og tilbakeholdte hubber",
  { skip: existsSync(new URL("../out/sitemap.xml", import.meta.url)) ? false : "out/ finnes ikke. Kjør `npm run build` først." },
  () => {
    assert.equal(INDEKSERBARE_HUBBER.filter((p) => TILBAKEHOLDTE_HUBBER.includes(p)).length, 0);
    assert.deepEqual(sjekkHubber(), []);
  },
);
