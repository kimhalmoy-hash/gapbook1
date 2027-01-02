// Forventede leirer uten uke viser en oversatt tekst i stedet for et ukenummer.
import test from "node:test";
import assert from "node:assert/strict";
import { ukeManglerTekst } from "../lib/pure.mjs";

test("tekst for manglende uke på norsk, svensk, engelsk og tysk", () => {
  assert.equal(ukeManglerTekst("nb"), "Uke ikke oppgitt");
  assert.equal(ukeManglerTekst("nb-NO"), "Uke ikke oppgitt");
  assert.equal(ukeManglerTekst("sv"), "Vecka inte angiven");
  assert.equal(ukeManglerTekst("sv-SE"), "Vecka inte angiven");
  assert.equal(ukeManglerTekst("en"), "Week not stated");
  assert.equal(ukeManglerTekst("en-IE"), "Week not stated");
  assert.equal(ukeManglerTekst("de"), "Woche nicht angegeben");
  assert.equal(ukeManglerTekst("de-DE"), "Woche nicht angegeben");
});
