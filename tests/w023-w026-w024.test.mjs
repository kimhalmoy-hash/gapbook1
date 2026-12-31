import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { katalog } from "./lib/last-katalog.mjs";
import { sorterEtterUke, sorterUkerFor, erBekreftetUke } from "../lib/sortering.mjs";
import { parseUkeNokkel, isoUke } from "../lib/pure.mjs";
import { sjekkInternlenker } from "../scripts/sjekk-internlenker.mjs";

const rute = (sti) => katalog.finnRute(sti.split("?")[0].split("/").filter(Boolean));
const side = (sti) => {
  const r = rute(sti);
  assert.ok(r, "mangler rute " + sti);
  return katalog.modell(r);
};

test("W-023: ferieboksene beholder eksisterende sider og bruker ellers feriesiden med kommunen valgt", () => {
  for (const prefix of ["", "/sv", "/en"]) {
    const horten = side(prefix + "/skoleruta/horten/");
    assert.equal(horten.skoleruteKort.ferier.length, 3);
    for (const f of horten.skoleruteKort.ferier) {
      assert.match(f.href, new RegExp("^" + prefix + "/(vinterferie|paskeferie|hostferie)/\\?kommune=horten$"));
      assert.ok(rute(f.href), f.href);
    }
    for (const r of katalog.alleRuter().filter((x) => x.kind === "ferieKommune" && (x.locale === "nb" ? "" : "/" + x.locale) === prefix)) {
      if (r.navn === "sommer") continue;
      const kommune = katalog.finnRute((prefix + "/skoleruta/" + r.kommuneSlug + "/").split("/").filter(Boolean));
      if (!kommune) continue;
      const bokser = katalog.modell(kommune).skoleruteKort?.ferier || [];
      const egen = "/" + r.slug.join("/") + "/";
      const sesong = egen.slice(prefix.length + 1).split("/")[0];
      const boks = bokser.find((f) => f.href?.slice(prefix.length + 1).startsWith(sesong + "/") || f.href?.slice(prefix.length + 1).startsWith(sesong + "?"));
      if (boks) assert.equal(boks.href, egen);
    }
    for (const r of katalog.alleRuter().filter((x) => x.kind === "skoleruta" && (x.locale === "nb" ? "" : "/" + x.locale) === prefix)) {
      for (const f of katalog.modell(r).skoleruteKort?.ferier || []) {
        assert.ok(f.href && rute(f.href), r.slug.join("/") + " → " + f.href);
      }
    }
  }
});

test("W-023: eksportkontrollen finner interne lenker til sider som ikke er bygget", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "weekslot-lenker-"));
  try {
    fs.mkdirSync(path.join(dir, "vinterferie"));
    fs.writeFileSync(path.join(dir, "vinterferie", "index.html"), "<p>ok</p>");
    fs.writeFileSync(path.join(dir, "index.html"),
      '<a href="/vinterferie/?kommune=horten">ok</a><a href="https://example.org/x">ekstern</a>' +
      '<a href="/gammel">videresending</a><a href="/vinterferie/horten/">mangler</a>' +
      '<a href="/by/horten">død videresending</a>');
    const res = sjekkInternlenker(dir, {
      siteUrl: "https://www.weekslot.com",
      redirects: [
        { source: "/gammel", destination: "/vinterferie/" },
        { source: "/by/:kommune", destination: "/skoleruta/:kommune" },
      ],
    });
    assert.equal(res.lenker, 4);
    assert.equal(res.feil.length, 2);
    assert.ok(res.feil.some((f) => f.includes("/vinterferie/horten/")));
    assert.ok(res.feil.some((f) => f.includes("/by/horten")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("W-026 og W-012: kommuneoversikten teller som forsiden og kommunesidene, uten Flere som kommune", () => {
  for (const prefix of ["", "/sv", "/en"]) {
    const hjem = side(prefix + "/");
    const liste = side(prefix + "/kommuner/").skoleaarKommuner;
    assert.ok(!liste.some((k) => k.slug === "flere"));
    const sum = liste.reduce((n, k) => n + k.antallTilbud, 0);
    const felles = hjem.leirer.filter((c) => c.kommuneSlug === "flere");
    assert.equal(sum + felles.length, hjem.leirer.length);
    assert.ok(felles.length > 0, "tilbud i flere kommuner skal fortsatt vises");
    for (const k of liste) {
      assert.equal(k.antallTilbud, hjem.leirer.filter((c) => c.kommuneSlug === k.slug).length, k.navn);
      assert.ok(rute(k.href), k.href);
    }
    for (const navn of ["oslo", "alta", "bodo", "fardar"]) {
      assert.equal(liste.find((k) => k.slug === navn).antallTilbud, side(prefix + "/skoleruta/" + navn + "/").leirer.length);
    }
    const sommer = side(prefix + "/sommerleir/");
    assert.ok(sommer.leirer.some((c) => c.kommuneSlug === "flere"));
    assert.ok(!sommer.filterKommuner.some((k) => k.slug === "flere"));
  }
  assert.ok(side("/kommuner/").skoleaarKommuner.some((k) => k.sommerFra));
});

test("W-024: sortering etter år og uke, bekreftede først innen samme uke, også over nyttår", () => {
  const lag = (id, sorterUker, status = "verifisert") => ({
    id, tittel: id, status, sesong: "sommer2027", uker: sorterUker, fjoraarsUker: null, sorterUker,
  });
  const liste = [
    lag("a-jan", ["2027-01"]),
    lag("b-aug", ["2027-32"]),
    lag("c-des", ["2026-52"]),
    lag("a-forventet", ["2027-08"], "forventet"),
    lag("z-bekreftet", ["2027-08"]),
    lag("d-nyttarsuke", ["2026-53"]),
    lag("e-ukjent", []),
    lag("f-passert", ["2026-40"]),
    lag("g-flere", ["2026-50", "2027-02"]),
  ];
  assert.deepEqual(
    sorterEtterUke(liste, "2026-12-21").map((c) => c.id),
    ["c-des", "d-nyttarsuke", "a-jan", "g-flere", "z-bekreftet", "a-forventet", "b-aug", "f-passert", "e-ukjent"],
  );
  assert.deepEqual(
    sorterUkerFor([{ sesong: "sommer2027", uke: "33,26", datoFra: null, datoTil: null, status: "forventet" }]),
    ["2027-26", "2027-33"],
  );
  assert.deepEqual(
    sorterUkerFor([{ sesong: "jul2027", uke: 53, datoFra: "2026-12-30", datoTil: "2026-12-31", status: "verifisert" }]),
    ["2026-53"],
  );

  const iDag = katalog.I_DAG;
  const naa = isoUke(iDag);
  const gjeldende = naa.aar + "-" + String(naa.uke).padStart(2, "0");
  for (const p of ["/", "/sommerleir/", "/vinterferie/", "/fotballskole/", "/skoleruta/bodo/", "/en/sommerleir/", "/sv/vinterferie/"]) {
    const cards = side(p).leirer;
    let forrige = "";
    let forrigeBekreftet = true;
    for (const c of cards) {
      const neste = c.sorterUker.find((u) => u >= gjeldende) || c.sorterUker.at(-1);
      assert.ok(parseUkeNokkel(neste), c.id);
      assert.ok(neste >= forrige, p + ": " + forrige + " før " + neste);
      if (neste === forrige && !forrigeBekreftet) assert.equal(erBekreftetUke(c), false, p + ": " + c.id);
      forrige = neste;
      forrigeBekreftet = erBekreftetUke(c);
    }
  }
});

test("W-021: kommende ferier vises først, adressen til Færder beholdes og Drammen viser påske uke 12–13", () => {
  for (const prefix of ["", "/sv", "/en"]) {
    const fardar = side(prefix + "/skoleruta/fardar/");
    const datoer = fardar.skoleruteKort.ferier.map((f) => f.label);
    const dram = side(prefix + "/skoleruta/drammen/");
    assert.equal(dram.skoleruteKort.ferier.find((f) => /12/.test(f.uker || ""))?.uker, "12–13");
    assert.deepEqual(datoer.length, 3);
    if (katalog.I_DAG >= "2026-10-10" && katalog.I_DAG < "2027-02-26") {
      assert.match(fardar.skoleruteKort.ferier[0].href, /\/vinterferie\/fardar\/$/);
      assert.match(fardar.skoleruteKort.ferier[2].href, /\/hostferie\//);
      assert.ok(!/Høstferie uke 41|Höstlov vecka 41|Autumn break week 41/.test(fardar.h1), fardar.h1);
    }
  }
});
