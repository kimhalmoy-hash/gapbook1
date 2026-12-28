import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { katalog } from "./lib/last-katalog.mjs";
const { finnRute, modell } = katalog;

const UT = new URL("../out/", import.meta.url);
const harOut = existsSync(new URL("index.html", UT));
const les = (sti) => readFileSync(new URL(sti, UT), "utf8");
const utenSkript = (html) => html.replace(/<script[\s\S]*?<\/script>/g, "");

test("W-001: kommunelisten flyttes under kortene og foldes sammen på vinter- og påskesider", { skip: !harOut }, () => {
  for (const sti of ["vinterferie/index.html", "paskeferie/index.html", "vinterferie/uke-8/index.html", "paskeferie/uke-13/index.html"]) {
    const html = utenSkript(les(sti));
    const filter = html.indexOf(">Filter<");
    const kort = html.indexOf("<article");
    const liste = html.indexOf("data-skolerute-liste");
    assert.ok(filter > 0 && kort > 0 && liste > 0, sti + ": mangler filter, kort eller sammenfoldet liste");
    assert.ok(filter < liste, sti + ": filter skal stå før kommunelisten");
    assert.ok(kort < liste, sti + ": kortene skal stå før kommunelisten");
    const details = html.slice(html.lastIndexOf("<details", liste), liste + 40);
    assert.ok(!/\sopen[\s>]/.test(details), sti + ": listen skal være sammenfoldet");
    assert.match(html, /Vis skoleruta for alle kommuner \(\d+\)/, sti);
  }
  // Lenkene i listen er fortsatt i HTML (SEO).
  const vinter = utenSkript(les("vinterferie/index.html"));
  const iListe = vinter.slice(vinter.indexOf("data-skolerute-liste"));
  assert.ok((iListe.match(/href="\/vinterferie\/[^"]+"/g) || []).length > 10, "interne lenker i sammenfoldet liste");
  // Sommerleir er uendret: ingen kommuneliste.
  assert.ok(!les("sommerleir/index.html").includes("data-skolerute-liste"));
});

test("W-001: ferieuke per kommune sendes til filteret", () => {
  const side = modell(finnRute(["vinterferie"]));
  const trondheim = side.ferieListe.find((f) => f.slug === "trondheim");
  assert.ok(trondheim, "Trondheim i kommunelisten");
  assert.match(trondheim.dato, /2027/);
});

test("W-002: filteret kjenner kommuner uten tilbud, med fylke og skolerute", () => {
  const side = modell(finnRute(["sommerleir"]));
  const malvik = side.filterKommuner.find((k) => k.slug === "malvik");
  assert.ok(malvik, "Malvik skal finnes i filterlisten");
  assert.equal(malvik.navn, "Malvik");
  assert.equal(malvik.fylke, "Trøndelag");
  assert.equal(malvik.skoleruteHref, "/skoleruta/malvik/");
  assert.equal(side.leirer.some((c) => c.kommuneSlug === "malvik"), false, "Malvik har ingen tilbud (ellers er testen utdatert)");
});

test("W-002: forsiden grupperer kommuner med tilbud først", { skip: !harOut }, () => {
  const html = utenSkript(les("index.html"));
  const med = html.indexOf('<optgroup label="Kommuner med tilbud">');
  const uten = html.indexOf('<optgroup label="Ingen tilbud ennå">');
  assert.ok(med > 0 && uten > med, "optgroups i riktig rekkefølge");
  assert.match(html.slice(med, uten), /<option value="trondheim">Trondheim(<!-- -->)? \((<!-- -->)?\d+/);
});

test("W-003: aldersfeltet på forsiden er ikke skjult på mobil", { skip: !harOut }, () => {
  const html = utenSkript(les("index.html"));
  const i = html.indexOf('id="hero-alder"');
  assert.ok(i > 0);
  const wrap = html.lastIndexOf("<div", i);
  assert.ok(!/class="hidden/.test(html.slice(wrap, i)), "aldersfeltet skal vises på mobil");
});

test("W-004: /hostferie/ viser bare vedtatte 2027-datoer og heter Høstferie 2027", () => {
  const side = modell(finnRute(["hostferie"]));
  assert.ok(side.ferieListe.length > 0, "noen kommuner har vedtatt høstferie 2027");
  for (const f of side.ferieListe) assert.match(f.dato, /2027/, f.kommune + ": " + f.dato);
  assert.ok(side.ferieListeMerknad && /ikke fastsatt ennå/.test(side.ferieListeMerknad));
});

test("W-004: ingen 2026-høstferiedatoer på /hostferie/, menyen sier Høstferie 2027, søkeboksen har ikke høstferie", { skip: !harOut }, () => {
  const html = utenSkript(les("hostferie/index.html"));
  assert.equal((html.match(/\d{1,2}\. \w+\.? 2026/g) || []).length, 0, "utgåtte 2026-datoer");
  assert.match(html, /<h1[^>]*>[^<]*2027/);
  const forside = utenSkript(les("index.html"));
  assert.match(forside, /Høstferie(<!-- -->)? 2027/);
  assert.ok(!forside.includes('value="ferie:host"'), "høstferie skal ikke være valg i søkeboksen");
});
