import test from "node:test";
import assert from "node:assert/strict";
import { katalog } from "./lib/last-katalog.mjs";
import { alderStatus, avledetAlderTekst, passerFilter, utledAlder } from "../lib/filter.mjs";

const side = (sti) => katalog.modell(katalog.finnRute(sti.split("/").filter(Boolean)));

test("W-011: ukjent alder beholdes, og utledet alder kommer bare fra entydig tekst", () => {
  assert.equal(utledAlder({ notat: "Passer for barn og unge" }), null);
  assert.equal(utledAlder({ notat: "Fjorår: født 2012–2018.", sesong: "vinter2027" }), null);
  assert.equal(utledAlder({ prisNotat: "Barn 4–8 år", notat: "Barn 10–12 år" }), null);
  const museum = utledAlder({ prisNotat: "Barn 4–18 år, ordinær billett" });
  assert.deepEqual(museum.aldre, [{ fra: 4, til: 18 }]);
  const fodt = utledAlder({ notat: "Leir for født 2012–2018.", sesong: "vinter2027" });
  assert.deepEqual(fodt.aldre, [{ fra: 8, til: 15 }]);
  assert.match(avledetAlderTekst(fodt, "nb"), /usikkert/);

  const vinter = side("/vinterferie").leirer;
  const k = vinter.find((c) => c.tittel.includes("Kristiansand museum"));
  assert.ok(k);
  assert.match(k.alderAvledet, /4–18 år/);
  assert.equal(alderStatus(k, "8"), "treff");
  assert.equal(alderStatus(k, "3"), "nei");
  const ukjent = vinter.find((c) => alderStatus(c, "8") === "ukjent");
  assert.ok(ukjent);
  assert.equal(passerFilter(ukjent, { kommune: "", uke: "", alder: "8", typer: [], apen: false }), true);
});

test("W-015: høstferien 2027 bruker samme data på nb, sv og en", () => {
  const datoer = side("/hostferie").ferieListe.map((f) => [f.slug, f.uke]);
  assert.ok(datoer.length > 0);
  for (const [pre, ord] of [["", "og"], ["/sv", "och"], ["/en", "and"]]) {
    const h = side(pre + "/hostferie");
    assert.deepEqual(h.ferieListe.map((f) => [f.slug, f.uke]), datoer);
    for (const f of h.ferieListe) assert.match(f.dato, /2027/);
    const m = h.sesongLenker.find((s) => s.navn === "host");
    assert.match(m.label, /2027$/);
    const hjem = side(pre || "/").sesongLenker.find((s) => s.navn === "host");
    assert.equal(hjem.host2027.uker, [...new Set(datoer.map((d) => d[1]))].sort((a, b) => a - b).join(" " + ord + " "));
  }
  assert.match(side("/sv/vinterferie").h1, / och /);
  assert.doesNotMatch(side("/sv/vinterferie").h1, / og /);
});
