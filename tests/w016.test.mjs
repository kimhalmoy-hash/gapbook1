// W-016 punkt 1, 3 og 4: land-, region- og bysider for SE, DE, AT, GB og IE
// bruker samme filter og kort som de norske feriesidene, viser uke og alder,
// og oversetter norske navnetillegg. Krever ferdig bygg (out/).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { oversettNavnetillegg } from "../lib/navnetillegg.mjs";

const ROT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROT, "out");

function les(sti) {
  const fil = path.join(OUT, sti, "index.html");
  assert.ok(existsSync(fil), "mangler " + fil + " (kjør npm run build før npm test)");
  return readFileSync(fil, "utf8");
}

function synlig(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, "");
}

const sider = [
  ["de", "de"],
  ["de/berlin", "de"],
  ["de/berlin/berlin", "de"],
  ["at", "de"],
  ["at/wien", "de"],
  ["se", "sv"],
  ["gb", "en"],
  ["ie", "en"],
];

test("W-016 punkt 1: land-, region- og bysider har filter og kort", () => {
  for (const [sti] of sider) {
    const html = synlig(les(sti));
    assert.ok(html.includes("data-landkort"), sti + " mangler filter og kort");
    assert.ok(html.includes("<article"), sti + " mangler kort");
    assert.ok(html.includes("<select"), sti + " mangler filterfelt");
    assert.ok(!/<ul class="mt-8 grid gap-3 sm:grid-cols-2">/.test(html), sti + " viser fortsatt den gamle listen");
  }
});

test("W-016 punkt 3: hvert kort viser uke og alder, med tekst når alder mangler", () => {
  const mangler = {
    de: "Alter nicht angegeben",
    sv: "Ålder inte angiven",
    en: "Age not stated",
  };
  const uke = { de: "Woche", sv: "Vecka", en: "Week" };
  for (const [sti, sprak] of sider) {
    const html = synlig(les(sti));
    const kort = html.match(/<article[\s\S]*?<\/article>/g) || [];
    assert.ok(kort.length > 0, sti);
    for (const k of kort) {
      assert.ok(k.includes(uke[sprak]), sti + " kort uten uke: " + k.slice(0, 180));
      const harAlder = /Jahre|years|år|from age|up to age|ab \d|Alter nicht angegeben|Age not stated|Ålder inte angiven/.test(k);
      assert.ok(harAlder, sti + " kort uten alder: " + k.slice(0, 180));
    }
  }
  const de = synlig(les("de"));
  assert.ok(de.includes(mangler.de), "tysk side skal si «Alter nicht angegeben» når alder mangler");
  const gb = synlig(les("gb"));
  assert.ok(gb.includes(mangler.en), "engelsk side skal si «Age not stated» når alder mangler");
});

test("W-016 punkt 4: norske navnetillegg oversettes til sidens språk", () => {
  assert.equal(oversettNavnetillegg("Fußball-Feriencamp (påske, uke 2)", "de-DE"), "Fußball-Feriencamp (Ostern, Woche 2)");
  assert.equal(oversettNavnetillegg("SommerCamp Zirkus (6–9 år)", "de-DE"), "SommerCamp Zirkus (6–9 Jahre)");
  assert.equal(oversettNavnetillegg("Waldheim Dobelgarten (to uker)", "de-DE"), "Waldheim Dobelgarten (zwei Wochen)");
  assert.equal(oversettNavnetillegg("Das legendäre Outdoorcamp (påske)", "de-AT"), "Das legendäre Outdoorcamp (Ostern)");
  assert.equal(oversettNavnetillegg("Sommerleir i music", "en-IE"), "Summer camp in music");
  assert.equal(oversettNavnetillegg("4H-gårdsläger från 10 år, vecka 25", "sv-SE"), "4H-gårdsläger från 10 år, vecka 25");

  const de = synlig(les("de"));
  const deTitler = [...de.matchAll(/<h2[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  assert.deepEqual(deTitler.filter((t) => /påske|høst|to uker|seilleir/.test(t)), [], "norske tillegg står igjen på /de/");
  const ie = synlig(les("ie"));
  const titler = [...ie.matchAll(/<h2[^>]*>\s*<a[^>]*>([\s\S]*?)<\/a>/g)].map((m) => m[1]);
  const igjen = titler.filter((t) => /påske|sommerleir|leir\b|\bi\b/.test(t));
  assert.deepEqual(igjen, [], "norske tillegg står igjen på /ie/");
});

test("W-016: kategorisider beholder listen, og kortene lenker fortsatt til arrangøren", () => {
  const kat = path.join(OUT, "de/berlin/berlin/sport/index.html");
  if (existsSync(kat)) {
    const html = synlig(readFileSync(kat, "utf8"));
    assert.ok(!html.includes("data-landkort"), "kategorisiden skal ikke få det nye filteret i denne runden");
  }
  const de = synlig(les("de"));
  assert.ok(/href="https?:\/\//.test(de), "kortene skal lenke til arrangøren");
});
