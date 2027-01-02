// W-029: ukefilter, ukesider og tellinger skal bruke samme uke som kortet når leiren starter i helgen før.
// W-035: kortetiketter på /en/ og /sv/ skal ikke være norske.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { campUker } from "../lib/pure.mjs";

const ROT = path.resolve(import.meta.dirname, "..");
const no = JSON.parse(readFileSync(path.join(ROT, "data", "leirer.json"), "utf8"));
const gl = JSON.parse(readFileSync(path.join(ROT, "data", "leirer-global.json"), "utf8"));
const finn = (liste, id) => {
  const r = liste.find((e) => e.id === id);
  assert.ok(r, `mangler rad ${id}`);
  return r;
};

test("W-029: rideleir som starter søndag i vinterferien teller bare i uka på kortet", () => {
  for (const id of [
    "stall-verdens-ende-rideleir-vinterferien-2027-overnatting-uke-8-vinter2027-u8",
    "langedrag-naturpark-rideleir-i-vinterferien-overnatting-vinter2027-u8",
  ]) {
    assert.deepEqual(campUker(finn(no, id)), ["2027-08"], id);
  }
  assert.deepEqual(campUker(finn(no, "stall-verdens-ende-rideleir-vinterferien-2027-overnatting-uke-9-vinter2027-u9")), ["2027-09"]);
});

test("W-029: sommerleir som starter fredag eller søndag før sin uke teller ikke i uka før", () => {
  assert.deepEqual(campUker(finn(no, "oksnoen-leir-oksnoen-sommerleir-periode-1-juniorleir-overnatting-sommer2027-u25")), ["2027-25"]);
  assert.deepEqual(campUker(finn(no, "langedrag-naturpark-rideleir-uke-25-overnatting-sommer2027-u25")), ["2027-25"]);
  assert.deepEqual(campUker(finn(no, "oksnoen-leir-oksnoen-sommerleir-periode-2-juniorleir-overnatting-sommer2027-u26")), ["2027-26"]);
});

test("W-029: leir som går over i neste uke beholder begge ukene", () => {
  assert.deepEqual(campUker(finn(no, "oksnoen-leir-oksnoen-sommerleir-periode-4-seniorleir-overnatting-sommer2027-u28")), ["2027-28", "2027-29"]);
});

test("W-029: søndagsstart med uke = ISO-uka for datoFra beholder den uka", () => {
  const rader = gl.filter((e) => /ankomst søndag/i.test(e.notat || "") && e.datoFra);
  assert.ok(rader.length > 0);
  for (const e of rader) {
    const uker = campUker(e);
    const forste = uker[0];
    assert.ok(forste, e.id);
    assert.ok(uker.includes(`2027-${String(e.uke).padStart(2, "0")}`) || uker.some((n) => Number(n.split("-")[1]) === Number(e.uke)), `${e.id}: ${uker}`);
  }
});

test("W-029: ingen norsk leir med helgestart teller i en uke før den oppgitte uka", () => {
  for (const e of no) {
    if (!e.datoFra || e.uke == null || e.uke === "") continue;
    const dag = new Date(`${e.datoFra}T00:00:00Z`).getUTCDay();
    if (![0, 5, 6].includes(dag)) continue;
    const oppgitt = Number(String(e.uke).match(/\d+/)?.[0]);
    if (!Number.isInteger(oppgitt)) continue;
    for (const n of campUker(e)) {
      const u = Number(n.split("-")[1]);
      if (u >= 20 === oppgitt >= 20) assert.ok(u >= oppgitt, `${e.id}: ${n} før uke ${oppgitt}`);
    }
  }
});

const ute = path.join(ROT, "out");
const harOut = existsSync(path.join(ute, "index.html"));

test("W-029: /vinterferie/uke-7/ viser ingen kort merket uke 8", { skip: harOut ? false : "out/ mangler" }, () => {
  const html = readFileSync(path.join(ute, "vinterferie", "uke-7", "index.html"), "utf8");
  assert.doesNotMatch(html, /rideleir-vinterferien-2027-overnatting-uke-8|langedrag-naturpark-rideleir-i-vinterferien/);
  const antall = (html.match(/<article/g) || []).length;
  assert.equal(antall, 16);
});

test("W-035: kortene på /en/ og /sv/ har oversatte etiketter", { skip: harOut ? false : "out/ mangler" }, () => {
  for (const [sti, uke, sted, alder] of [
    ["en", "Week", "Place", "Age"],
    ["sv", "Vecka", "Plats", "Ålder"],
  ]) {
    const html = readFileSync(path.join(ute, sti, "vinterferie", "index.html"), "utf8");
    assert.doesNotMatch(html, /<dt class="sr-only">(Uke|Sted|Alder|Sted og alder)<\/dt>/, sti);
    assert.ok(html.includes(`<dt class="sr-only">${uke}</dt>`), `${sti}: ${uke}`);
    assert.ok(html.includes(`<dt class="sr-only">${sted}</dt>`), `${sti}: ${sted}`);
    assert.ok(html.includes(`<dt class="sr-only">${alder}</dt>`), `${sti}: ${alder}`);
    const synlig = html.replace(/<script[\s\S]*?<\/script>/g, "");
    assert.doesNotMatch(synlig, /20\d\d-pris/, `${sti}: norsk prisetikett`);
  }
  const nb = readFileSync(path.join(ute, "vinterferie", "index.html"), "utf8");
  assert.ok(nb.includes('<dt class="sr-only">Uke</dt>'));
  assert.match(nb, /2026-pris/);
});
