import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { campUker, grupperLeirer, medSlug } from "../lib/pure.mjs";
import { sorterEtterUke, sorterUkerFor, ukeGruppe } from "../lib/sortering.mjs";
import { filterUker, passerFilter } from "../lib/filter.mjs";

const ROT = path.resolve(import.meta.dirname, "..");
const les = (f) => JSON.parse(fs.readFileSync(path.join(ROT, f), "utf8"));
let tmp;

const norsk = {
  ...les("data/leirer.json")[0],
  id: "testleir-vinter-vinter2027-u7",
  tittel: "Aaa testleir uten vinterferieuke",
  tilbyder: "Testarrangør uten uke",
  sesong: "vinter2027",
  uke: 7,
  datoFra: null,
  datoTil: null,
  status: "forventet",
  notat: "",
  demo: false,
  dod: false,
  lenkestatus: "ok",
};
const sommer = {
  ...norsk,
  id: "testleir-sommer-sommer2027-u27",
  tittel: "Aaa testleir uten sommeruke",
  sesong: "sommer2027",
  uke: 27,
};

function skriv(fil, data) {
  const p = path.join(tmp, fil);
  fs.rmSync(p, { force: true });
  fs.writeFileSync(p, JSON.stringify(data));
}

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "weekslot-uke-null-"));
  // Kopier kode slik at skriptene leser data fra den midlertidige mappen.
  for (const d of ["lib", "scripts", "components", "config"]) fs.cpSync(path.join(ROT, d), path.join(tmp, d), { recursive: true });
  fs.mkdirSync(path.join(tmp, "tests"));
  fs.cpSync(path.join(ROT, "tests/lib"), path.join(tmp, "tests/lib"), { recursive: true });
  for (const d of ["node_modules", "package.json", "tsconfig.json"]) fs.symlinkSync(path.join(ROT, d), path.join(tmp, d));
  fs.mkdirSync(path.join(tmp, "data"));
  for (const d of fs.readdirSync(path.join(ROT, "data"))) {
    fs.symlinkSync(path.join(ROT, "data", d), path.join(tmp, "data", d));
  }
});

after(() => {
  if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
});

function valider(rader, fil = "data/leirer.json") {
  skriv("data/leirer.json", fil === "data/leirer.json" ? rader : []);
  skriv("data/leirer-global.json", fil === "data/leirer-global.json" ? rader : []);
  return spawnSync(process.execPath, [path.join(tmp, "scripts/valider.mjs")], { cwd: tmp, encoding: "utf8" });
}

test("(a) forventet med uke null er gyldig og beholder ID med -u27", () => {
  const rad = { ...sommer, uke: null };
  const r = valider([rad, { ...norsk, uke: null }]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmp, "data/leirer.json"), "utf8"))[0].id, "testleir-sommer-sommer2027-u27");
  assert.equal(grupperLeirer([rad])[0][0].id, rad.id);

  const global = les("data/leirer-global.json")[0];
  const g = valider([{ ...global, id: "global-testleir-sommer2027-u27", sesong: "sommer2027", uke: null, datoFra: null, datoTil: null, status: "forventet" }], "data/leirer-global.json");
  assert.equal(g.status, 0, g.stderr);
});

test("(b) verifisert og delvis med uke null er ugyldig", () => {
  for (const status of ["verifisert", "delvis"]) {
    const r = valider([{ ...sommer, status, uke: null }]);
    assert.equal(r.status, 1, status);
    assert.match(r.stderr, /testleir-sommer-sommer2027-u27: uke kan ikke leses \(null\)/);
  }
  for (const uke of ["", "ukjent", 0, 54]) {
    const r = valider([{ ...sommer, status: "forventet", uke }]);
    assert.equal(r.status, 1, "forventet med " + JSON.stringify(uke));
    assert.match(r.stderr, /uke kan ikke leses/);
  }
  for (const status of ["verifisert", "delvis", "forventet"]) {
    const r = valider([{ ...sommer, status, uke: 27 }]);
    assert.equal(r.status, 0, r.stderr);
  }
});

function kort(e) {
  const fjor = e.status === "forventet" && e.sesong.startsWith("sommer");
  return {
    id: e.id,
    tittel: e.tittel,
    sesong: e.sesong,
    status: e.status,
    datoFra: e.datoFra,
    uker: campUker(e),
    fjoraarsUker: fjor && e.uke != null ? [e.uke] : fjor ? [] : null,
    sorterUker: sorterUkerFor([e]),
  };
}

test("(c) sortering setter forventede uten uke sist i egen sesong og teller dem ikke i ukefilter", () => {
  const utenVinter = { ...norsk, uke: null };
  const utenSommer = { ...sommer, uke: null };
  const liste = [
    kort(utenSommer),
    kort(utenVinter),
    kort({ ...norsk, id: "v7", tittel: "V7", uke: 7, status: "verifisert" }),
    kort({ ...norsk, id: "v9", tittel: "V9", uke: 9, status: "verifisert" }),
    kort({ ...sommer, id: "s30", tittel: "S30", uke: 30, status: "verifisert" }),
    kort({ ...sommer, id: "h41", tittel: "H41", sesong: "host2027", uke: 41, status: "verifisert" }),
  ];
  assert.deepEqual(
    sorterEtterUke(liste, "2027-01-02").map((c) => c.id),
    ["v7", "v9", utenVinter.id, "s30", utenSommer.id, "h41"],
  );
  assert.equal(ukeGruppe(kort(utenSommer), "2027-01-02"), "2:9999-99");
  assert.deepEqual(sorterEtterUke([kort(utenSommer)], "2027-01-02").map((c) => c.id), [utenSommer.id]);

  for (const e of [utenVinter, utenSommer, { ...utenVinter, datoFra: "2027-02-15", datoTil: "2027-02-19" }]) {
    assert.deepEqual(campUker(e), []);
    const c = kort(e);
    assert.deepEqual(filterUker(c), []);
    assert.equal(passerFilter(c, { kommune: "", uke: "", alder: "", typer: [] }), true);
    assert.equal(passerFilter(c, { kommune: "", uke: "7", alder: "", typer: [] }), false);
    assert.equal(passerFilter(c, { kommune: "", uke: "27", alder: "", typer: [] }), false);
  }

  const grupper = grupperLeirer([
    utenSommer,
    { ...sommer, id: "testleir-sommer-sommer2027-u25", uke: 25 },
  ]);
  assert.deepEqual(grupper[0].map((e) => e.uke), [25, null]);
  assert.equal(medSlug(grupper)[0].slug, medSlug(grupperLeirer([sommer]))[0].slug);
});


test("(c) katalog, ukesider og visning fungerer med uke null", () => {
  const utenVinter = { ...norsk, uke: null };
  const utenSommer = { ...sommer, uke: null };
  skriv("data/leirer.json", [...les("data/leirer.json"), utenVinter, utenSommer]);
  skriv("data/leirer-global.json", les("data/leirer-global.json"));
  fs.writeFileSync(path.join(tmp, "ts-hooks-visning.mjs"), String.raw`import fs from "node:fs";
import { createRequire } from "node:module";
const ts = createRequire(import.meta.url)("./node_modules/typescript");
export { resolve } from "./tests/lib/ts-hooks.mjs";
export async function load(url, ctx, next) {
  if (url.endsWith(".json")) return next(url, { ...ctx, importAttributes: { type: "json" } });
  if (url.endsWith(".tsx")) {
    const out = ts.transpileModule(fs.readFileSync(new URL(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
    });
    return { format: "module", source: out.outputText, shortCircuit: true };
  }
  return next(url, ctx);
}`);
  fs.writeFileSync(path.join(tmp, "kjor.mjs"), String.raw`import assert from "node:assert/strict";
import { register, createRequire } from "node:module";
register(new URL("./ts-hooks-visning.mjs", import.meta.url));
const kreves = createRequire(import.meta.url);
const k = await import("./lib/katalog.ts");
const { copy } = await import("./lib/i18n.ts");
const React = kreves("react");
const { renderToStaticMarkup } = kreves("react-dom/server");
const { CampCard } = await import("./components/CampCard.tsx");
const { CampDetail } = await import("./components/CampDetail.tsx");

const ider = ["testleir-vinter-vinter2027-u7", "testleir-sommer-sommer2027-u27"];
for (const locale of ["nb", "sv", "en"]) {
  const pre = locale === "nb" ? [] : [locale];
  const hjem = k.modell(k.finnRute(pre));
  const mangler = { nb: "Uke ikke oppgitt", sv: "Vecka inte angiven", en: "Week not stated" }[locale];
  for (const id of ider) {
    const c = hjem.leirer.find((x) => x.ukerader.some((r) => r.id === id));
    assert.ok(c, locale + " mangler " + id);
    assert.equal(c.ukeLabel, mangler);
    assert.deepEqual(c.uker, []);
    assert.deepEqual(c.sorterUker, []);
    assert.equal(c.ukerader[0].id, id);
    assert.equal(c.ukerader[0].ukeLabel, mangler);
    const samme = hjem.leirer.filter((x) => x.sesong === c.sesong && x.id !== c.id);
    assert.ok(samme.length > 0);
    const pos = hjem.leirer.indexOf(c);
    for (const x of samme) assert.ok(hjem.leirer.indexOf(x) < pos, x.id + " skal komme før " + id);

    const tekst = copy(locale);
    const kortHtml = renderToStaticMarkup(React.createElement(CampCard, { camp: c, tekst }));
    assert.ok(kortHtml.includes(c.tittel));
    assert.ok(kortHtml.includes(mangler), locale);
    assert.doesNotMatch(kortHtml, /Forventet uke|Förväntad vecka|Expected week|data-forventet-uke/);
    if (locale !== "nb") assert.doesNotMatch(kortHtml, /sr-only">Uke<|Uke ikke oppgitt/);

    const detalj = k.finnRute(c.href.split("/").filter(Boolean));
    assert.ok(detalj, c.href);
    const side = k.modell(detalj);
    k.metadataFor(detalj);
    k.jsonLd(detalj, side);
    const detaljHtml = renderToStaticMarkup(React.createElement(CampDetail, { camp: side.leirer[0], crumbs: side.crumbs, tekst: side.tekst, locale }));
    const nar = detaljHtml.match(/<dd class="mt-1.5">([\s\S]*?)<\/dd>/);
    assert.ok(nar);
    assert.ok(nar[1].includes(mangler), locale);
    assert.doesNotMatch(nar[1], /(?:uke|vecka|week)\s*\d|null/i);
  }
}
let ukesider = 0;
for (const r of k.alleRuter()) {
  if (r.kind !== "ferieUke") continue;
  ukesider++;
  const side = k.modell(r);
  assert.ok(!side.leirer.some((c) => c.ukerader.some((x) => ider.includes(x.id))), r.slug.join("/"));
}
assert.ok(ukesider > 0);`);
  const r = spawnSync(process.execPath, [path.join(tmp, "kjor.mjs")], {
    cwd: tmp,
    encoding: "utf8",
    env: { ...process.env, NODE_NO_WARNINGS: "1" },
  });
  assert.equal(r.status, 0, r.stdout + "\n" + r.stderr);
});

test("(d) kort på landsider viser oversatt tekst når forventede leirer har uke null", () => {
  // Gjenbruker TypeScript-lasteren fra forrige test.
  const kjor = String.raw`import assert from "node:assert/strict";
import fs from "node:fs";
import { register, createRequire } from "node:module";
register(new URL("./ts-hooks-visning.mjs", import.meta.url));
const kreves = createRequire(import.meta.url);
const { lagLandkort } = await import("./lib/landkort.ts");
const { COPY } = await import("./lib/i18n.ts");
const { sorterEtterUke } = await import("./lib/sortering.mjs");
const { filterUker } = await import("./lib/filter.mjs");
const React = kreves("react");
const { renderToStaticMarkup } = kreves("react-dom/server");
const { CampCard } = await import("./components/CampCard.tsx");
const alle = JSON.parse(fs.readFileSync("data/leirer-global.json", "utf8"));

for (const [land, maal, ukeord] of [["DE","de-DE","Woche"],["AT","de-AT","Woche"],["SE","sv-SE","Vecka"],["GB","en-GB","Week"],["IE","en-IE","Week"]]) {
  const base = alle.find((e) => e.land === land && !e.dod && e.lenkestatus !== "utløpt");
  assert.ok(base, land);
  const uten = { ...base, id: "test-land-uten-uke", tittel: "Aaa unik testleir uten ukemerking (6–9 år)", tilbyder: "Unik testarrangør", sesong: "sommer2027", status: "forventet", uke: null, datoFra: null, datoTil: null, alderFra: null, alderTil: null };
  const vanlig = { ...uten, id: "test-land-med-uke", tittel: "Bbb unik testleir med ukemerking", uke: 27, status: "verifisert" };
  const tekst = { ...(maal.startsWith("sv") ? COPY.sv : COPY.en), htmlLang: maal, ageMissing: "AGE-MISSING" };
  for (const variant of [uten, { ...uten, datoFra: "2027-07-04", datoTil: "2027-07-09" }]) {
    const kort = lagLandkort([variant, vanlig], [variant, vanlig], maal, "2027-01-02");
    const c = kort.find((x) => x.id === variant.id);
    assert.ok(c, land);
    const mangler = { DE: "Woche nicht angegeben", AT: "Woche nicht angegeben", SE: "Vecka inte angiven", GB: "Week not stated", IE: "Week not stated" }[land];
    assert.equal(c.ukeLabel, mangler, land);
    assert.deepEqual(c.uker, [], land);
    assert.deepEqual(c.sorterUker, [], land);
    assert.deepEqual(filterUker(c), [], land);
    assert.deepEqual(sorterEtterUke(kort, "2027-01-02").map((x) => x.id), [vanlig.id, variant.id], land);
    const html = renderToStaticMarkup(React.createElement(CampCard, { camp: c, tekst }));
    assert.ok(html.includes(mangler), land + ": " + html);
    assert.ok(!html.includes(ukeord + " 27"), land + ": " + html);
    assert.ok(!html.includes("null"), land + ": " + html);
    assert.ok(html.includes("AGE-MISSING"), land);
    if (variant.datoFra) assert.ok(html.includes(c.datoLabel), land);
    const normal = kort.find((x) => x.id === vanlig.id);
    assert.equal(normal.ukeLabel, ukeord + " 27");
  }
}`;
  fs.writeFileSync(path.join(tmp, "kjor-land.mjs"), kjor);
  skriv("data/leirer-global.json", les("data/leirer-global.json"));
  const r = spawnSync(process.execPath, [path.join(tmp, "kjor-land.mjs")], {
    cwd: tmp,
    encoding: "utf8",
    env: { ...process.env, NODE_NO_WARNINGS: "1" },
  });
  assert.equal(r.status, 0, r.stdout + "\n" + r.stderr);
});
