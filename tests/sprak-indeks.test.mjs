import assert from "node:assert/strict";
import test from "node:test";
import { erToppNivaHub, harUnikTekst, svEnKanIndekseres, UNIK_TEKST } from "../lib/sprak-indeks.mjs";
import { katalog } from "./lib/last-katalog.mjs";

const { alleRuter, finnRute, indekserbar, metadataFor, sammeSti } = katalog;

const HUBER_SV = [
  "/sv/",
  "/sv/arrangor/",
  "/sv/idrettsleir/",
  "/sv/seilleir/",
  "/sv/skoleruta/",
  "/sv/sommerleir/",
  "/sv/type/gaming-kodekurs/",
  "/sv/type/kodekurs/",
  "/sv/type/multiaktivitet/",
  "/sv/type/musikk/",
  "/sv/type/naturleir/",
  "/sv/type/ridning/",
  "/sv/type/vannsport-seilleir/",
  "/sv/vinterferie/",
];
const HUBER_EN = HUBER_SV.map((s) => s.replace(/^\/sv/, "/en"));

test("UNIK_TEKST er tom og slår ikke inn automatisk på oversatt mal", () => {
  assert.equal(UNIK_TEKST.size, 0);
  assert.equal(harUnikTekst({ kind: "ferieKommune", locale: "sv" }, "/sv/sommerleir/oslo/"), false);
  assert.equal(harUnikTekst({ kind: "ferieKommune", locale: "sv", unikTekst: true }, "/sv/sommerleir/oslo/"), true);
  assert.equal(
    svEnKanIndekseres({ kind: "ferieKommune", locale: "sv", unikTekst: true }, "/sv/sommerleir/oslo/"),
    true,
  );
  assert.equal(svEnKanIndekseres({ kind: "ferieKommune", locale: "sv" }, "/sv/sommerleir/oslo/"), false);
  assert.equal(svEnKanIndekseres({ kind: "hjem", locale: "sv" }, "/sv/"), true);
  assert.equal(svEnKanIndekseres({ kind: "personvern", locale: "en" }, "/en/privacy/"), false);
  assert.equal(svEnKanIndekseres({ kind: "leir", locale: "nb" }, "/leir/x/"), true);
  assert.equal(svEnKanIndekseres({ kind: "global", locale: "en", indeks: true }, "/gb/"), true);
  assert.equal(erToppNivaHub({ kind: "sesong" }), true);
  assert.equal(erToppNivaHub({ kind: "type" }), true);
  assert.equal(erToppNivaHub({ kind: "ferieKommune" }), false);
  assert.equal(erToppNivaHub({ kind: "leir" }), false);
  assert.equal(erToppNivaHub({ kind: "personvern" }), false);
});

test("indekserbare sv- og en-sider er bare forside og toppnivå-hubber", () => {
  const sv = alleRuter().filter((r) => r.locale === "sv" && indekserbar(r)).map((r) => sammeSti(r, r.locale)).sort();
  const en = alleRuter().filter((r) => r.locale === "en" && indekserbar(r)).map((r) => sammeSti(r, r.locale)).sort();
  assert.deepEqual(sv, [...HUBER_SV].sort());
  assert.deepEqual(en, [...HUBER_EN].sort());
});

test("sv/en by-, uke-, fylke- og leirsider finnes fortsatt, men er noindex", () => {
  const stier = [
    ["sv", "sommerleir", "oslo"],
    ["en", "sommerleir", "oslo"],
    ["sv", "vinterferie", "oslo"],
    ["en", "vinterferie", "uke-8"],
    ["sv", "sommerleir", "fylke", "vestland"],
    ["en", "idrettsleir", "stavanger"],
    ["sv", "leir", "ekt-rideskole-og-husdyrpark-sommerrideleir-uke-25-ekebergsletta-oslo-oslo"],
    ["en", "leir", "ekt-rideskole-og-husdyrpark-sommerrideleir-uke-25-ekebergsletta-oslo-oslo"],
    ["sv", "integritet"],
    ["en", "privacy"],
  ];
  for (const slug of stier) {
    const rute = finnRute(slug);
    assert.ok(rute, slug.join("/"));
    assert.equal(indekserbar(rute), false, slug.join("/"));
    assert.deepEqual(metadataFor(rute).robots, { index: false, follow: true }, slug.join("/"));
  }
});

test("nb-hubber, bysider og personvern er fortsatt indekserbare, hostferie- og påskehubber følger terskelen", () => {
  for (const slug of [[], ["vinterferie"], ["sommerleir"], ["skoleruta"], ["arrangor"], ["personvern"], ["sommerleir", "oslo"], ["vinterferie", "oslo"]]) {
    const rute = finnRute(slug);
    assert.ok(rute, slug.join("/") || "/");
    assert.equal(indekserbar(rute), true, slug.join("/") || "/");
  }
  assert.equal(indekserbar(finnRute(["paskeferie"])), false);
  assert.equal(indekserbar(finnRute(["sv", "paskeferie"])), false);
  assert.equal(indekserbar(finnRute(["en", "paskeferie"])), false);
  assert.equal(indekserbar(finnRute(["hostferie"])), false);
  assert.equal(indekserbar(finnRute(["sv", "sommerleir"])), true);
  assert.equal(indekserbar(finnRute(["en", "vinterferie"])), true);
});

test("hreflang på sv/en-hub er komplett og gjensidig; nb-byside peker ikke til noindex-varianter", () => {
  const hub = metadataFor(finnRute(["sv", "vinterferie"])).alternates.languages;
  assert.equal(hub["nb-NO"]?.endsWith("/vinterferie/"), true);
  assert.equal(hub["sv-NO"]?.endsWith("/sv/vinterferie/"), true);
  assert.equal(hub["en-NO"]?.endsWith("/en/vinterferie/"), true);
  assert.equal(hub["x-default"]?.endsWith("/vinterferie/"), true);
  const enHub = metadataFor(finnRute(["en", "sommerleir"])).alternates.languages;
  assert.equal(enHub["nb-NO"]?.endsWith("/sommerleir/"), true);
  assert.equal(enHub["sv-NO"]?.endsWith("/sv/sommerleir/"), true);
  assert.equal(enHub["en-NO"]?.endsWith("/en/sommerleir/"), true);
  assert.equal(enHub["x-default"], enHub["nb-NO"]);

  const nbBy = metadataFor(finnRute(["sommerleir", "oslo"])).alternates.languages;
  assert.equal(nbBy["nb-NO"]?.endsWith("/sommerleir/oslo/"), true);
  assert.equal(nbBy["x-default"], nbBy["nb-NO"]);
  assert.equal(nbBy["sv-NO"], undefined);
  assert.equal(nbBy["en-NO"], undefined);
  const svBy = metadataFor(finnRute(["sv", "sommerleir", "oslo"])).alternates.languages;
  assert.deepEqual(svBy, {});
  const enLeir = metadataFor(finnRute(["en", "leir", "ekt-rideskole-og-husdyrpark-sommerrideleir-uke-25-ekebergsletta-oslo-oslo"])).alternates.languages;
  assert.deepEqual(enLeir, {});
});
