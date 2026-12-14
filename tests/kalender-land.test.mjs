import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { LANDKVOTE, byggKalendere, hubberSomSlippes, kalenderTall, kildeErFersk, lesSluppet, merkKoe } from "../lib/kalender-land.mjs";
import { parseSkolekalender, validerSkolekalender } from "../lib/skolekalender.mjs";
import { SEARCH_CONSOLE_VERIFISERT } from "../lib/terskel.mjs";

const puljer = JSON.parse(readFileSync(new URL("../data/gb-puljer.json", import.meta.url), "utf8"));
const { sider, innhold } = byggKalendere("2026-12-01", puljer);

test("kilder eldre enn 90 dager er ikke ferske", () => {
  assert.equal(kildeErFersk("2026-11-28", "2026-11-28"), true);
  assert.equal(kildeErFersk("2026-08-01", "2026-11-28"), false);
  assert.equal(SEARCH_CONSOLE_VERIFISERT, false);
});

test("kalendere bygges fra verifiserte rader og køen holder 150", () => {
  const tall = kalenderTall(sider);
  assert.equal(tall.SE.bygget, 21);
  assert.equal(tall.SE.indeks, 21);
  assert.equal(tall.SE.koe, 0);
  assert.equal(tall.DE.bygget, 16);
  assert.equal(tall.DE.indeks, 16);
  assert.equal(tall.AT.indeks, 9);
  assert.equal(tall.IE.bygget, 1);
  assert.equal(tall.IE.indeks, 1);
  assert.ok(tall.GB.bygget > 150);
  assert.equal(tall.GB.indeks, 158); // 145→158: 13 nye GB-kalendersider sluppet 14.12.2026 (LANDKVOTE GB 163 = 158 + 5 hubber)
  assert.equal(tall.GB.indeks + tall.GB.koe, tall.GB.bygget);
  assert.equal(sider.some((side) => side.path === "/ie/school-holidays/" && side.indeks), true);
  const sachsen = innhold.get("/de/sachsen/schulferien/");
  assert.ok(sachsen.perioder.length > 0);
  assert.ok(sachsen.delomrade.length > 0);
  assert.equal(sachsen.perioder.some((rad) => /Fronleichnam/i.test(rad.navn) && /Gemeinden/.test(rad.navn)), false);
  assert.ok(sachsen.delomrade.some((rad) => rad.omrade.includes("Fronleichnam") || rad.navn.includes("Fronleichnam")));
  assert.equal(sider.some((side) => /^\/(us|ca|au|fr)\//.test(side.path)), false);
});

test("skjema v3 godtar var, thanksgiving, distrikt og tom ferie_type", () => {
  const csv = [
    "land,region_niva,region_kode,region,overordnet_region,skolear,ferie_type,navn_lokalt,fra,til,iso_uke_fra,iso_uke_til,fridager,kilde_url,kilde_type,kilde_hentet,status,merknad,kilde_url_2",
    "US,stat,US-CA,California,,2026/27,var,Spring break,2027-04-05,2027-04-09,2027-W14,2027-W14,5,https://example.test/ca,myndighet-side,2026-11-28,verifisert,,",
    "US,distrikt,US-NY-NYCDOE,New York City,New York,2026/27,thanksgiving,Thanksgiving break,2026-11-26,2026-11-27,2026-W48,2026-W48,2,https://example.test/nyc,myndighet-side,2026-11-28,verifisert,,",
    "CA,distrikt,CA-ON-TDSB,Toronto District,Ontario,2026/27,var,March break,2027-03-15,2027-03-19,2027-W11,2027-W11,5,https://example.test/tdsb,myndighet-side,2026-11-28,verifisert,,",
    "FR,academie,FR-PAR,Paris,,2026/27,,Vacances,,,,,,,ikke funnet,2026-11-28,ikke funnet,Kalenderen er ikke lest,",
    "AU,stat,AU-NSW,New South Wales,,2026/27,,School holidays,,,,,,,ikke publisert,2026-11-28,ikke publisert,Ikke publisert,",
  ].join("\n");
  const { rader, feil } = parseSkolekalender(csv);
  assert.deepEqual(feil, []);
  assert.deepEqual(validerSkolekalender(rader), []);
  const avvist = validerSkolekalender([{ ...rader[0], ferie_type: "", status: "verifisert" }]);
  assert.ok(avvist.some((linje) => linje.includes("ferie_type")));
  const utenProvins = validerSkolekalender([{ ...rader[1], overordnet_region: "" }]);
  assert.ok(utenProvins.some((linje) => linje.includes("overordnet_region")));
  const snudd = validerSkolekalender([{ ...rader[0], fra: "2027-04-09", til: "2027-04-05", status: "uavklart" }]);
  assert.equal(snudd.some((linje) => linje.includes("fra etter til")), false);
  const snuddVerifisert = validerSkolekalender([{ ...rader[0], fra: "2027-04-09", til: "2027-04-05" }]);
  assert.ok(snuddVerifisert.some((linje) => linje.includes("fra etter til")));
});

test("allerede slupne kalendersider fortrenges ikke av nye sider med bedre rang", () => {
  const side = (path, rang) => ({ land: "GB", slag: "kalender", path, rang, indeks: false, koe: false });
  const gamle = [side("/gb/england/a/school-holidays/", 10), side("/gb/england/b/school-holidays/", 11), side("/gb/england/c/school-holidays/", 12)];
  const ny = side("/gb/england/ny/school-holidays/", 1);
  const sluppet = new Set(gamle.map((s) => s.path));
  // kvote 8 gir tak 3 for GB (5 plasser går til hubber)
  merkKoe([ny, ...gamle], { kvote: 8, sluppet, landKvote: {} });
  assert.deepEqual(gamle.map((s) => s.indeks), [true, true, true]);
  assert.equal(ny.indeks, false);
  assert.equal(ny.koe, true);
  // uten slupne sider ville den nye siden tatt plassen til siste side (feilen vi ikke skal ha)
  const a = [side("/gb/england/a/school-holidays/", 10), side("/gb/england/b/school-holidays/", 11), side("/gb/england/c/school-holidays/", 12), side("/gb/england/ny/school-holidays/", 1)];
  merkKoe(a, { kvote: 8, sluppet: new Set(), landKvote: {} });
  assert.equal(a[2].indeks, false);
});

test("alle sider i data/kalender-sluppet.json er fortsatt indekserbare, og ingen ny side tar kvoten deres", () => {
  const sluppet = lesSluppet();
  const { sider: nå } = byggKalendere("2026-12-14", puljer);
  const indeks = new Set(nå.filter((s) => s.indeks).map((s) => s.path));
  const mangler = [...sluppet].filter((p) => !indeks.has(p));
  assert.deepEqual(mangler, []);
  const tall = kalenderTall(nå);
  assert.ok(tall.GB.indeks <= LANDKVOTE.GB - 5);
});

const NYE_GB = ["west-sussex", "wandsworth", "lambeth", "bolton", "salford", "walsall", "sefton", "cumberland", "westmorland-and-furness", "merton", "calderdale", "bury", "hammersmith-and-fulham"].map((n) => "/gb/england/" + n + "/school-holidays/");

test("GB-slipp 14.12: de 13 nye sidene er indekserbare, ingen eldre side skyves ut, hubbene står", () => {
  const { sider: nå } = byggKalendere("2026-12-14", puljer);
  const per = new Map(nå.map((s) => [s.path, s]));
  for (const sti of NYE_GB) assert.equal(per.get(sti)?.indeks, true, sti);
  const tall = kalenderTall(nå);
  assert.equal(tall.GB.indeks, 158);
  assert.equal(tall.GB.indeks, 145 + NYE_GB.length);
  const hubber = hubberSomSlippes(nå);
  for (const sti of ["/gb/", "/gb/england/", "/gb/scotland/", "/gb/wales/", "/gb/northern-ireland/"]) assert.ok(hubber.has(sti), sti);
  assert.equal(tall.GB.indeks + [...hubber].filter((s) => s.startsWith("/gb/")).length, LANDKVOTE.GB);
});

test("taket for GB er hevet akkurat nok: 163 totalt, andre land uendret på 150", () => {
  assert.deepEqual(LANDKVOTE, { GB: 163 });
});
