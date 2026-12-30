import test from "node:test";
import assert from "node:assert/strict";
import { katalog } from "./lib/last-katalog.mjs";
import { alderStatus, erForventetUke, fasettTekst, filterUker, maalForUke, passerFilter, tomForslag } from "../lib/filter.mjs";
import { FILTER_TYPER, filterTyper, normaliserType, typeNavnFilter } from "../lib/typer.mjs";

const side = (sti) => katalog.modell(katalog.finnRute(sti.split("/").filter(Boolean)));
const base = { kommune: "", uke: "", alder: "", typer: [], apen: false };
const medTyper = (leirer) => leirer.map((c) => ({ ...c, _typer: filterTyper(c) }));

test("W-017: forsiden og feriesidene bruker samme uker og beholder forventet merking", () => {
  const hjem = side("/");
  const sommer = side("/sommerleir");
  for (const sesong of hjem.sesongLenker.filter((s) => s.antall > 0)) {
    const ferie = side(sesong.href);
    const uker = new Set(ferie.leirer.flatMap(filterUker));
    for (const u of uker) {
      for (const c of ferie.leirer) {
        const h = hjem.leirer.find((x) => x.id === c.id);
        assert.ok(h, c.id);
        assert.deepEqual(filterUker(h), filterUker(c));
      }
      const f = { ...base, uke: String(u) };
      const paaForsiden = hjem.leirer.filter((c) => passerFilter(c, f));
      const paaFerien = ferie.leirer.filter((c) => passerFilter(c, f));
      const maal = maalForUke(hjem.leirer, "", String(u), "", hjem.sesongLenker);
      if (maal.href === sesong.href) {
        assert.deepEqual(paaForsiden.map((c) => c.id).sort(), paaFerien.map((c) => c.id).sort());
      }
    }
  }
  const forventet = sommer.leirer.find((c) => c.fjoraarsUker?.length);
  assert.ok(forventet);
  const u = forventet.fjoraarsUker[0];
  assert.equal(passerFilter(forventet, { ...base, uke: String(u) }), true);
  assert.equal(erForventetUke(forventet, u), true);
  assert.equal(maalForUke(hjem.leirer, "baerum", "26", "10", hjem.sesongLenker).href, "/sommerleir/");
  assert.equal(maalForUke(side("/en").leirer, "", "8", "", side("/en").sesongLenker).href, "/en/vinterferie/");
});

test("W-017: uke i flere sesonger beholdes på forsiden med alle treff", () => {
  const hjem = side("/");
  const vinter = hjem.leirer.find((c) => c.sesong.startsWith("vinter"));
  const sommer = hjem.leirer.find((c) => c.sesong.startsWith("sommer"));
  const a = { ...vinter, id: "a", uker: ["2027-33"], fjoraarsUker: null };
  const b = { ...sommer, id: "b", uker: [], fjoraarsUker: [33] };
  const maal = maalForUke([a, b], "", "33", "", hjem.sesongLenker);
  assert.equal(maal.href, null);
  assert.deepEqual([...maal.sesonger].sort(), ["sommer", "vinter"]);
});

test("W-018: tom tilstand foreslår bare filtre som gir treff", () => {
  const vinter = medTyper(side("/vinterferie").leirer);
  const f = { ...base, kommune: "alesund", uke: "7", typer: ["skikurs"] };
  const forslag = tomForslag(vinter, f);
  assert.ok(forslag.length > 0);
  for (const v of forslag) {
    const faktisk = vinter.filter((c) => passerFilter(c, v.f));
    assert.ok(faktisk.length > 0);
    assert.equal(v.antall, faktisk.length);
  }
  assert.ok(forslag.some((v) => v.f.kommune === "alesund" && v.f.uke === "8"));

  const bamble = tomForslag(vinter, { ...base, kommune: "bamble", alder: "9" });
  assert.ok(bamble.every((v) => v.antall > 0));
  assert.ok(!bamble.some((v) => v.fjernet.length === 1 && v.fjernet[0] === "alder"));
});

test("W-019: typer samles, kan være flere, og gamle typeverdier beholder treff", () => {
  assert.ok(Object.keys(FILTER_TYPER).length >= 10 && Object.keys(FILTER_TYPER).length <= 12);
  for (const k of Object.keys(FILTER_TYPER)) {
    for (const locale of ["nb", "sv", "en"]) {
      const navn = typeNavnFilter(k, locale);
      assert.equal(navn.charAt(0), navn.charAt(0).toUpperCase(), navn);
    }
  }
  const hjem = medTyper(side("/").leirer);
  for (const c of hjem) {
    assert.ok(c._typer.length > 0, c.id);
    for (const t of c._typer) assert.ok(FILTER_TYPER[t], c.id + ": " + t);
    const gammel = [c.typeSlug];
    assert.ok(passerFilter(c, { ...base, typer: gammel }), c.id);
    assert.ok(c._typer.includes(normaliserType(c.typeSlug)), c.id + ": gammel type " + c.typeSlug);
  }
  const paske = medTyper(side("/paskeferie").leirer);
  const fotball = paske.filter((c) => /fotball/i.test(c.tittel + " " + c.tilbyder) && (c.typeSlug === "idrettsleir" || c.typeSlug === "fotballskole"));
  assert.ok(fotball.length >= 2);
  for (const c of fotball) {
    assert.ok(c._typer.includes("idrettsleir"), c.tittel);
    assert.ok(passerFilter(c, { ...base, typer: ["fotballskole"] }), c.tittel);
  }
  const turn = hjem.filter((c) => c.typeSlug === "turn" || /vintercamp turn/i.test(c.tittel));
  assert.ok(turn.length > 0);
  for (const c of turn) assert.ok(c._typer.includes("turn") && c._typer.includes("idrettsleir"), c.tittel);

  const museum = hjem.find((c) => /turnering/i.test(c.tittel) && c.typeSlug !== "turn");
  if (museum) assert.ok(!museum._typer.includes("turn"));
});

test("småfikser: tall uten kjent alder skrives tydelig", () => {
  assert.equal(fasettTekst({ kjent: 0, ukjent: 2 }), "(2 uten alder)");
  assert.equal(fasettTekst({ kjent: 3, ukjent: 0 }), "(3)");
  assert.equal(fasettTekst({ kjent: 0, ukjent: 0 }), "(0)");
  assert.equal(fasettTekst({ kjent: 1, ukjent: 2 }, "sv"), "(1 + 2 utan ålder)");
  const c = { aldre: [] };
  assert.equal(alderStatus(c, "9"), "ukjent");
});
