"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { sorterEtterUke, sorteringsPlass, ukeGruppe } from "@/lib/sortering.mjs";
import { CampCard } from "@/components/CampCard";
import { statusMerke, typeGruppeNokkel } from "@/lib/design";
import { FILTER_TYPER, filterTyper, normaliserType, typeNavnFilter } from "@/lib/typer.mjs";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView } from "@/lib/katalog";
import { alderHjelp, alderStatus, fasettTekst as fasett, filterUker, passerFilter, tilbudOrd, tomForslag, utenAlderTekst } from "@/lib/filter.mjs";

type Sortering = "uke" | "pris" | "alder";

export function HolidayFilterView({
  leirer,
  tekst,
  locale,
  midtISlot,
  kommuneFerie,
  filterKommuner,
  iDag = "",
}: {
  leirer: CampView[];
  tekst: Copy;
  locale: Locale | "de";
  midtISlot?: React.ReactNode;
  /** Ferieuke per kommune (slug → linje), vises over kortene når kommunen er valgt. */
  kommuneFerie?: Record<string, string>;
  /** Alle kjente kommuner (også uten tilbud), med fylke og skolerute-lenke. */
  filterKommuner?: { slug: string; navn: string; fylke: string | null; skoleruteHref: string | null }[];
  /** Byggedato, slik at server og nettleser sorterer likt. */
  iDag?: string;
}) {
  const [kommune, setKommune] = useState("");
  const [uke, setUke] = useState("");
  const [alder, setAlder] = useState("");
  const [valgteTyper, setValgteTyper] = useState<string[]>([]);
  const [kunApen, setKunApen] = useState(false);
  const [sortering, setSortering] = useState<Sortering>("uke");
  const [filterApenMobil, setFilterApenMobil] = useState(false);
  const [hydrert, setHydrert] = useState(false);
  const fasettTekst = (v: { kjent: number; ukjent: number }) => fasett(v, locale);

  // Les URL-parametre ved oppstart (?kommune=...&uke=...&alder=...&type=...&apen=1&sort=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const k = params.get("kommune") || "";
    const u = params.get("uke") || "";
    const a = params.get("alder") || "";
    const t = params.get("type");
    const ap = params.get("apen") === "1";
    const s = params.get("sort");
    if (k) setKommune(k);
    if (u) setUke(u);
    if (a) setAlder(a);
    if (t) setValgteTyper(t.split(",").filter(Boolean));
    if (ap) setKunApen(true);
    if (s === "pris" || s === "uke" || s === "alder") setSortering(s);
    setHydrert(true);
  }, []);

  // Oppdater URL-parametre når filteret endres
  useEffect(() => {
    if (!hydrert) return;
    const params = new URLSearchParams();
    if (kommune) params.set("kommune", kommune);
    if (uke) params.set("uke", uke);
    if (alder) params.set("alder", alder);
    if (valgteTyper.length) params.set("type", valgteTyper.join(","));
    if (kunApen) params.set("apen", "1");
    if (sortering !== "uke") params.set("sort", sortering);
    const q = params.toString();
    const neste = `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", neste);
  }, [hydrert, kommune, uke, alder, valgteTyper, kunApen, sortering]);

  const kommuner = useMemo(() => {
    const sett = new Map<string, string>();
    for (const c of leirer) sett.set(c.kommuneSlug, c.kommune);
    // W-012: samleverdien «Flere» er ikke en kommune. Tilbudet vises fortsatt i listen.
    sett.delete("flere");
    // W-002: valgt ?kommune= skal vises i feltet også når kommunen har 0 tilbud på denne siden.
    if (kommune && !sett.has(kommune)) {
      const kjent = filterKommuner?.find((k) => k.slug === kommune);
      if (kjent) sett.set(kjent.slug, kjent.navn);
    }
    return [...sett.entries()].sort((a, b) => a[1].localeCompare(b[1], tekst.htmlLang));
  }, [leirer, tekst.htmlLang, kommune, filterKommuner]);

  const antallPerKommune = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of leirer) m.set(c.kommuneSlug, (m.get(c.kommuneSlug) || 0) + 1);
    return m;
  }, [leirer]);

  const valgtKommuneInfo = kommune ? filterKommuner?.find((k) => k.slug === kommune) || null : null;
  const valgtKommuneUtenTilbud = Boolean(kommune && !antallPerKommune.get(kommune));
  const kommuneFerieLinje = kommune && kommuneFerie ? kommuneFerie[kommune] || null : null;

  const uker = useMemo(() => {
    const sett = new Set<number>();
    for (const c of leirer) for (const nr of filterUker(c)) sett.add(nr);
    return [...sett].sort((a, b) => a - b);
  }, [leirer]);

  const filterLeirer = useMemo(
    () => leirer.map((c) => ({ ...c, _gruppe: typeGruppeNokkel(c.typeSlug), _typer: filterTyper(c) })),
    [leirer],
  );

  const typer = useMemo(() => {
    const sett = new Map<string, { nokkel: string; label: string; farge: string }>();
    for (const c of filterLeirer) {
      for (const nokkel of c._typer) {
        if (!sett.has(nokkel)) {
          sett.set(nokkel, {
            nokkel,
            label: typeNavnFilter(nokkel, locale),
            farge: FILTER_TYPER[nokkel]?.farge || "#EFE9DC",
          });
        }
      }
    }
    // Ukjente typer i delte lenker skal fortsatt kunne fjernes.
    for (const t of valgteTyper) {
      const nokkel = normaliserType(t);
      if (!sett.has(nokkel)) sett.set(nokkel, { nokkel, label: typeNavnFilter(nokkel, locale), farge: "#EFE9DC" });
    }
    return [...sett.values()].sort((a, b) => a.label.localeCompare(b.label, tekst.htmlLang));
  }, [filterLeirer, locale, tekst.htmlLang, valgteTyper]);

  const filtrert = useMemo(() => {
    const f = { kommune, uke, alder, typer: valgteTyper, apen: kunApen };
    const ut = filterLeirer
      .map((c, i) => (passerFilter(c, f) ? leirer[i] : null))
      .filter((c): c is CampView => c !== null);

    const kopi = [...ut];
    if (sortering === "pris") {
      kopi.sort((a, b) => {
        const pa = a.prisNok ?? Number.MAX_SAFE_INTEGER;
        const pb = b.prisNok ?? Number.MAX_SAFE_INTEGER;
        return pa - pb || a.tittel.localeCompare(b.tittel, tekst.htmlLang);
      });
    } else if (sortering === "alder") {
      kopi.sort((a, b) => {
        const aa = a.alderFra ?? Number.MAX_SAFE_INTEGER;
        const ab = b.alderFra ?? Number.MAX_SAFE_INTEGER;
        return aa - ab || a.tittel.localeCompare(b.tittel, tekst.htmlLang);
      });
    } else {
      kopi.splice(0, kopi.length, ...sorterEtterUke(kopi, iDag, uke, tekst.htmlLang));
    }
    // Ukjent alder står alltid etter bekreftede alders-treff, uansett sortering.
    if (alder) {
      return [
        ...kopi.filter((c) => alderStatus(c, alder) !== "ukjent"),
        ...kopi.filter((c) => alderStatus(c, alder) === "ukjent"),
      ];
    }
    return kopi;
  }, [leirer, filterLeirer, kommune, uke, alder, valgteTyper, kunApen, sortering, tekst.htmlLang, iDag]);

  const f = { kommune, uke, alder, typer: valgteTyper, apen: kunApen };
  const ukjente = alder ? filtrert.filter((c) => alderStatus(c, alder) === "ukjent").length : 0;
  const bekreftede = filtrert.length - ukjente;

  // Antall for hvert valg beregnes på klienten ut fra de andre aktive filtrene.
  // Ingen ekstra statiske sider trengs.
  const fasetter = (() => {
    type Tall = { kjent: number; ukjent: number };
    const kommuneTall = new Map<string, Tall>();
    const ukeTall = new Map<string, Tall>();
    const typeTall = new Map<string, Tall>();
    const alleKommuner: Tall = { kjent: 0, ukjent: 0 };
    const alleTider: Tall = { kjent: 0, ukjent: 0 };
    const apen: Tall = { kjent: 0, ukjent: 0 };
    const leggTil = (v: Tall, u: boolean) => { if (u) v.ukjent++; else v.kjent++; };
    const ok = (m: Map<string, Tall>, k: string, u: boolean) => {
      let v = m.get(k);
      if (!v) { v = { kjent: 0, ukjent: 0 }; m.set(k, v); }
      leggTil(v, u);
    };
    for (const c of filterLeirer) {
      const u = alderStatus(c, alder) === "ukjent";
      if (passerFilter(c, f, "kommune")) {
        ok(kommuneTall, c.kommuneSlug, u);
        leggTil(alleKommuner, u);
      }
      if (passerFilter(c, f, "uke")) {
        leggTil(alleTider, u);
        for (const n of filterUker(c)) ok(ukeTall, String(n), u);
      }
      if (passerFilter(c, f, "type")) for (const t of c._typer) ok(typeTall, t, u);
      if (passerFilter(c, f, "apen") && statusMerke(c, locale).kode === "apen") leggTil(apen, u);
    }
    const hent = (m: Map<string, Tall>, k: string): Tall => m.get(k) || { kjent: 0, ukjent: 0 };
    return { kommuneTall, ukeTall, typeTall, alleKommuner, alleTider, apen, hent };
  })();
  // W-018: samme telling som kommunefeltet, med alder og øvrige filter tatt med.
  const naermeste = (() => {
    if (!valgtKommuneUtenTilbud || !valgtKommuneInfo?.fylke || !filterKommuner) return [];
    const info = new Map(filterKommuner.map((k) => [k.slug, k]));
    return [...fasetter.kommuneTall.entries()]
      .filter(([slug, tall]) => slug !== kommune && slug !== "flere" && info.get(slug)?.fylke === valgtKommuneInfo.fylke && tall.kjent + tall.ukjent > 0)
      .map(([slug, tall]) => ({ slug, tall, navn: info.get(slug)?.navn || slug }))
      .sort((a, b) => b.tall.kjent - a.tall.kjent || b.tall.ukjent - a.tall.ukjent || a.navn.localeCompare(b.navn, tekst.htmlLang))
      .slice(0, 5);
  })();

  function naboHref(slug: string): string {
    const params = new URLSearchParams();
    params.set("kommune", slug);
    if (uke) params.set("uke", uke);
    if (alder) params.set("alder", alder);
    if (valgteTyper.length) params.set("type", valgteTyper.join(","));
    if (kunApen) params.set("apen", "1");
    if (sortering !== "uke") params.set("sort", sortering);
    return "?" + params.toString();
  }

  const tomFasett = (v: { kjent: number; ukjent: number }) => v.kjent + v.ukjent === 0;
  const fasettLyd = (v: { kjent: number; ukjent: number }) =>
    v.kjent + " " + tilbudOrd(v.kjent, locale) + (alder && v.ukjent ? ", " + utenAlderTekst(v.ukjent, locale) : "");
  const apenAntall = fasetter.apen.kjent + fasetter.apen.ukjent;
  const synligeUker = uke && Number.isInteger(Number(uke)) && !uker.includes(Number(uke))
    ? [...uker, Number(uke)].sort((x, y) => x - y)
    : uker;

  const aktiveFiltre =
    (kommune ? 1 : 0) + (uke ? 1 : 0) + (alder ? 1 : 0) + valgteTyper.length + (kunApen ? 1 : 0);

  function toggleType(nokkel: string) {
    setValgteTyper((prev) => (prev.some((x) => normaliserType(x) === nokkel) ? prev.filter((x) => normaliserType(x) !== nokkel) : [...prev, nokkel]));
  }

  function nullstill() {
    setKommune("");
    setUke("");
    setAlder("");
    setValgteTyper([]);
    setKunApen(false);
    setSortering("uke");
  }

  const labels = {
    filter: locale === "de" ? "Filter" : locale === "sv" ? "Filter" : locale === "en" ? "Filters" : "Filter",
    uke: locale === "de" ? "Woche" : locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke",
    alder: locale === "de" ? "Alter des Kindes" : locale === "sv" ? "Barnets ålder" : locale === "en" ? "Child's age" : "Barnets alder",
    type: locale === "de" ? "Art der Aktivität" : locale === "sv" ? "Typ av aktivitet" : locale === "en" ? "Activity type" : "Type aktivitet",
    kunApen: locale === "de" ? "Nur offene Anmeldung" : locale === "sv" ? "Endast öppen anmälan" : locale === "en" ? "Open registration only" : "Kun åpen påmelding",
    sorter: locale === "de" ? "Sortieren" : locale === "sv" ? "Sortera" : locale === "en" ? "Sort by" : "Sorter",
    sortUke: locale === "de" ? "Woche" : locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke",
    sortPris: locale === "de" ? "Niedrigster Preis" : locale === "sv" ? "Lägsta pris" : locale === "en" ? "Lowest price" : "Laveste pris",
    sortAlder: locale === "de" ? "Alter" : locale === "sv" ? "Ålder" : locale === "en" ? "Age" : "Alder",
    nullstill: locale === "de" ? "Filter zurücksetzen" : locale === "sv" ? "Rensa filter" : locale === "en" ? "Reset filters" : "Nullstill filter",
  };

  const tr = (nb: string, sv: string, en: string, de?: string) =>
    locale === "de" ? (de ?? en) : locale === "sv" ? sv : locale === "en" ? en : nb;
  const kommuneNavnValgt = kommune ? kommuner.find(([slug]) => slug === kommune)?.[1] || kommune : "";
  const typeNavnValgt = valgteTyper.map((t) => typeNavnFilter(normaliserType(t), locale)).join(", ");

  const valgFelt: string[] = [];
  if (kommune) valgFelt.push(tr("Kommune", "Kommun", "Municipality", "Ort") + ": " + kommuneNavnValgt);
  if (uke) valgFelt.push(labels.uke + ": " + uke);
  if (alder) valgFelt.push(tr("Alder", "Ålder", "Age", "Alter") + ": " + alder);
  if (valgteTyper.length) valgFelt.push(tr("Type", "Typ", "Type", "Art") + ": " + typeNavnValgt);
  if (kunApen) valgFelt.push(labels.kunApen);

  function fjernNavn(k: string): string {
    if (k === "kommune") return kommuneNavnValgt;
    if (k === "uke") return labels.uke + " " + uke;
    if (k === "alder") return tr("alder " + alder + " år", "ålder " + alder + " år", "age " + alder, "Alter " + alder);
    if (k === "typer") return tr("Type", "Typ", "Type", "Art") + ": " + typeNavnValgt;
    return labels.kunApen;
  }

  const forslag = filtrert.length === 0 && aktiveFiltre > 0 ? tomForslag(filterLeirer, f, (c, ny) => passerFilter(c, ny)) : [];

  function antallDetalj(v: { kjent: number; ukjent: number }): string {
    if (!v.ukjent) return "";
    if (!v.kjent) return " (" + utenAlderTekst(v.ukjent, locale) + ")";
    return " (" + v.kjent + " " + tr("med bekreftet alder", "med bekräftad ålder", "with confirmed age", "mit bestätigtem Alter") + ", " + utenAlderTekst(v.ukjent, locale) + ")";
  }

  function samletTekst(v: (typeof forslag)[number]): string {
    const ny = v.f;
    const deler: string[] = [];
    if (ny.uke) deler.push(locale === "de" ? "in Woche " + ny.uke : locale === "en" ? "in week " + ny.uke : locale === "sv" ? "vecka " + ny.uke : "i uke " + ny.uke);
    if (ny.alder) deler.push(locale === "de" ? "für " + ny.alder + " Jahre" : locale === "en" ? "for age " + ny.alder : "for " + ny.alder + " år");
    if (locale === "sv" && ny.alder) deler[deler.length - 1] = "för " + ny.alder + " år";
    if (ny.typer.length) deler.push("(" + ny.typer.map((t) => typeNavnFilter(normaliserType(t), locale)).join(", ") + ")");
    if (ny.apen) deler.push(tr("med åpen påmelding", "med öppen anmälan", "with open registration", "mit offener Anmeldung"));
    const rest = deler.length ? " " + deler.join(" ") : "";
    const antall = v.antall + " " + tilbudOrd(v.antall, locale) + rest + antallDetalj(v);
    const vis = v.antall === 1 ? tr("Vis det.", "Visa det.", "Show it.", "Anzeigen.") : tr("Vis dem.", "Visa dem.", "Show them.", "Anzeigen.");
    if (ny.kommune) {
      const navn = kommuner.find(([slug]) => slug === ny.kommune)?.[1] || ny.kommune;
      return navn + tr(" har ", " har ", " has ", " hat ") + antall + ". " + vis;
    }
    return tr("Alle kommuner har ", "Alla kommuner har ", "All municipalities have ", "Alle Orte haben ") + antall + ". " + vis;
  }

  const tomHjelp = valgFelt.length ? (
    <div data-tom-filter>
      <p className="mt-2 text-sm text-ink">
        {tr("Valgene som gir null treff", "Valen som ger noll träffar", "Filters that give no matches", "Filter ohne Treffer")}:{" "}
        <strong>{valgFelt.join(" · ")}</strong>
      </p>
      {forslag.length ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {forslag.map((v) => {
            const enkel = v.fjernet.length === 1;
            const key = enkel ? (v.fjernet[0] === "typer" ? "type" : v.fjernet[0]) : v.fjernet.map((k) => k === "typer" ? "type" : k).join(",");
            return (
              <button
                key={key + JSON.stringify(v.f)}
                type="button"
                className="btn-outline text-sm"
                data-fjern-filter={key}
                onClick={() => {
                  setKommune(v.f.kommune);
                  setUke(v.f.uke);
                  setAlder(v.f.alder);
                  setValgteTyper(v.f.typer);
                  setKunApen(v.f.apen);
                  document.getElementById("filter-resultat")?.focus();
                }}
              >
                {enkel
                  ? tr("Fjern", "Ta bort", "Remove", "Entfernen") + " " + fjernNavn(v.fjernet[0]) + " → " + v.antall + " " + tilbudOrd(v.antall, locale) + antallDetalj(v)
                  : samletTekst(v)}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  ) : null;

  const filterPanel = (
    <aside className="rounded-[22px] border-[2.5px] border-ink bg-card p-5" aria-label={labels.filter}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink">{labels.filter}</h2>
        {aktiveFiltre > 0 ? (
          <button type="button" onClick={nullstill} className="btn-outline inline-flex min-h-[44px] items-center justify-center px-3 py-2 text-sm font-semibold text-ink">
            {labels.nullstill}
          </button>
        ) : null}
      </div>

      <p id="filter-antall-forklaring" className="mt-2 text-xs text-muted">
        {locale === "de"
          ? "Die Zahlen zeigen Treffer mit deinen anderen Filtern."
          : locale === "sv"
          ? "Siffrorna visar träff med dina andra filter."
          : locale === "en"
            ? "The numbers show matches with your other filters."
            : "Tallene viser treff med de andre filtrene dine."}
        {alder
          ? locale === "de"
            ? " (2 + 3 ohne Altersangabe) bedeutet 2 Treffer für das Alter und 3 ohne Altersangabe."
            : locale === "sv"
            ? " (2 + 3 utan ålder) betyder 2 träffar för åldern och 3 utan angiven ålder."
            : locale === "en"
              ? " (2 + 3 no age given) means 2 matches for the age and 3 without a specified age."
              : " (2 + 3 uten alder) betyr 2 treff for alderen og 3 uten oppgitt alder."
          : ""}
      </p>

      {/* Kommune */}
      {kommuner.length > 1 || (kommune && kommuner.some(([slug]) => slug === kommune)) ? (
        <div className="mt-4 grid gap-1.5">
          <label htmlFor="filter-kommune" className="font-display text-sm font-semibold text-ink">
            {tekst.filters.place}
          </label>
          <select
            id="filter-kommune"
            className="input-playful"
            value={kommune}
            onChange={(e) => setKommune(e.target.value)}
          >
            <option value="">{tekst.filters.all} {fasettTekst(fasetter.alleKommuner)}</option>
            {kommuner.map(([slug, navn]) => {
              const tall = fasetter.hent(fasetter.kommuneTall, slug);
              return (
                <option key={slug} value={slug} disabled={tomFasett(tall) && kommune !== slug}>
                  {navn} {fasettTekst(tall)}
                </option>
              );
            })}
          </select>
        </div>
      ) : null}

      {/* Uke (runde knapper med aria-pressed, valgt uke i marine) */}
      {uker.length > 0 ? (
        <fieldset className="mt-5">
          <legend className="font-display text-sm font-semibold text-ink">{labels.uke}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {synligeUker.map((u) => {
              const valgt = uke !== "" && Number(uke) === u;
              const tall = fasetter.hent(fasetter.ukeTall, String(u));
              const av = tomFasett(tall) && !valgt;
              return (
                <button
                  key={u}
                  type="button"
                  aria-pressed={valgt}
                  aria-disabled={av || undefined}
                  aria-label={labels.uke + " " + u + ": " + fasettLyd(tall)}
                  onClick={() => { if (!av) setUke(valgt ? "" : String(u)); }}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border-2 px-3 font-display text-sm font-semibold transition-colors ${
                    valgt
                      ? "border-ink bg-ink text-white"
                      : av
                        ? "cursor-not-allowed border-ink/20 bg-paper-2 text-muted opacity-60"
                        : "border-ink bg-paper text-ink hover:bg-paper-2"
                  }`}
                >
                  {u} <span className="text-xs font-normal">{fasettTekst(tall)}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Barnets alder */}
      <div className="mt-5 grid gap-1.5">
        <label htmlFor="filter-alder" className="font-display text-sm font-semibold text-ink">
          {labels.alder}
        </label>
        <input
          id="filter-alder"
          type="number"
          min={3}
          max={18}
          inputMode="numeric"
          placeholder="f.eks. 10"
          className="input-playful"
          value={alder}
          onChange={(e) => setAlder(e.target.value)}
          aria-describedby="filter-alder-hjelp"
        />
        <p id="filter-alder-hjelp" className="text-xs text-muted">{alderHjelp(locale)}</p>
      </div>

      {/* Kun åpen påmelding */}
      <div className="mt-2">
        <label
          htmlFor="filter-apen"
          className={"flex min-h-[44px] items-center gap-2.5 text-sm font-medium " + (
            apenAntall === 0 && !kunApen ? "cursor-not-allowed text-muted opacity-60" : "cursor-pointer text-ink"
          )}
        >
          <input
            id="filter-apen"
            type="checkbox"
            checked={kunApen}
            aria-disabled={apenAntall === 0 && !kunApen ? true : undefined}
            onChange={(e) => {
              if (apenAntall === 0 && !kunApen) return;
              setKunApen(e.target.checked);
            }}
            className="h-4 w-4 shrink-0 accent-ink"
          />
          <span>{labels.kunApen} {fasettTekst(fasetter.apen)}
            <span className="sr-only">: {fasettLyd(fasetter.apen)}</span>
          </span>
        </label>
      </div>

      {/* Type aktivitet (avkrysning med fargeprikk i typefargen) */}
      {typer.length > 1 ? (
        <fieldset className="mt-5">
          <legend className="font-display text-sm font-semibold text-ink">{labels.type}</legend>
          <div className="mt-2 grid gap-1">
            {typer.map((t) => {
              const id = `filter-type-${t.nokkel}`;
              const checked = valgteTyper.some((x) => normaliserType(x) === t.nokkel);
              const tall = fasetter.hent(fasetter.typeTall, t.nokkel);
              const av = tomFasett(tall) && !checked;
              return (
                <label
                  key={t.nokkel}
                  htmlFor={id}
                  className={`flex min-h-[40px] items-center gap-2.5 rounded-[12px] px-1.5 text-sm ${
                    av ? "cursor-not-allowed text-muted opacity-60" : "cursor-pointer text-ink hover:bg-paper"
                  }`}
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    aria-disabled={av || undefined}
                    aria-label={t.label + ": " + fasettLyd(tall)}
                    onChange={() => { if (!av) toggleType(t.nokkel); }}
                    className="h-4 w-4 shrink-0 accent-ink"
                  />
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-ink"
                    style={{ backgroundColor: t.farge }}
                    aria-hidden="true"
                  />
                  <span>{t.label} <span className="text-muted">{fasettTekst(tall)}</span></span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

    </aside>
  );

  return (
    <div className="lg:grid lg:grid-cols-[270px_1fr] lg:items-start lg:gap-8">
      {/* Mobil: Filter-knapp over kortene */}
      <div className="mb-5 lg:hidden">
        <button
          type="button"
          aria-expanded={filterApenMobil}
          onClick={() => setFilterApenMobil((v) => !v)}
          className="btn-outline w-full justify-between"
        >
          <span>
            {labels.filter}
            {aktiveFiltre > 0 ? ` (${aktiveFiltre})` : ""}
          </span>
          <span aria-hidden="true">{filterApenMobil ? "−" : "+"}</span>
        </button>
        {filterApenMobil ? <div className="mt-3">{filterPanel}</div> : null}
      </div>

      {/* Desktop: Filter til venstre */}
      <div className="hidden lg:block">{filterPanel}</div>

      {/* Høyre: antall treff, sortering og kort i rutenett */}
      <div className="min-w-0">
        {kommuneFerieLinje ? (
          <p className="mb-4 rounded-[16px] border-2 border-ink bg-paper-2 px-4 py-3 font-display text-base font-semibold text-ink" data-kommune-ferie>
            {kommuneFerieLinje}
          </p>
        ) : null}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p id="filter-resultat" tabIndex={-1} className="font-display text-lg font-bold text-ink" aria-live="polite">
            {alder ? (
              <>
                {locale === "de" ? `${bekreftede} Treffer für ${alder} Jahre` : locale === "sv" ? `${bekreftede} träffar för ${alder} år` : locale === "en" ? `${bekreftede} ${bekreftede === 1 ? "match" : "matches"} for age ${alder}` : `${bekreftede} treff for ${alder} år`}
                {ukjente > 0 ? <span className="font-sans text-base font-medium"> + {utenAlderTekst(ukjente, locale)}</span> : null}
              </>
            ) : tekst.filters.count.replace("{n}", String(filtrert.length))}
          </p>
          <div className="flex items-center gap-2">
            <label htmlFor="filter-sortering" className="text-sm font-medium text-muted">
              {labels.sorter}
            </label>
            <select
              id="filter-sortering"
              className="input-playful w-auto"
              value={sortering}
              onChange={(e) => setSortering(e.target.value as Sortering)}
            >
              <option value="uke">{labels.sortUke}</option>
              <option value="pris">{labels.sortPris}</option>
              <option value="alder">{labels.sortAlder}</option>
            </select>
          </div>
        </div>

        {filtrert.length ? (
          <>
            {(midtISlot && aktiveFiltre === 0 && filtrert.length > 6 ? [filtrert.slice(0, 6), filtrert.slice(6)] : [filtrert]).map((del, delIndeks) => {
              const kort = (liste: CampView[]) => (
                <div className="camp-grid">
                  {liste.map((camp) => (
                    <CampCard key={camp.id} camp={camp} tekst={tekst} alderFilter={alder} ukeFilter={uke} />
                  ))}
                </div>
              );
              let innhold: React.ReactNode = kort(del);
              if (sortering === "uke") {
                const gruppeFor = (c: CampView) => (alder && alderStatus(c, alder) === "ukjent" ? "ukjent|" : "") + ukeGruppe(c, iDag, uke);
                const grupper: { nokkel: string; start: number; liste: CampView[] }[] = [];
                const offset = delIndeks === 0 ? 0 : 6;
                del.forEach((c, j) => {
                  const nokkel = gruppeFor(c);
                  const sist = grupper[grupper.length - 1];
                  if (sist && sist.nokkel === nokkel) sist.liste.push(c);
                  else grupper.push({ nokkel, start: offset + j, liste: [c] });
                });
                const aar = new Set(filtrert.map((c) => sorteringsPlass(c, iDag, uke).nokkel.slice(0, 4)).filter((x) => x !== "9999"));
                innhold = (
                  <div className="space-y-5">
                    {grupper.map((g, gi) => {
                      const fortsetter = g.start > 0 && gruppeFor(filtrert[g.start - 1]) === g.nokkel;
                      let n = g.liste.length;
                      for (let k = g.start - 1; k >= 0 && gruppeFor(filtrert[k]) === g.nokkel; k--) n++;
                      for (let k = g.start + g.liste.length; k < filtrert.length && gruppeFor(filtrert[k]) === g.nokkel; k++) n++;
                      const plass = sorteringsPlass(g.liste[0], iDag, uke);
                      const ukeNr = Number(plass.nokkel.slice(5));
                      const aarNr = plass.nokkel.slice(0, 4);
                      const ukeNavn = plass.gruppe === 2
                        ? tr("Uke ikke oppgitt", "Vecka inte angiven", "Week not specified", "Woche nicht angegeben")
                        : tr("Uke ", "Vecka ", "Week ", "Woche ") + ukeNr + (aar.size > 1 ? ", " + aarNr : "");
                      return (
                        <Fragment key={g.nokkel + "-" + g.start}>
                          <div data-uke-overskrift={fortsetter ? undefined : plass.nokkel} className={gi > 0 ? "pt-2" : ""}>
                            {fortsetter ? null : (
                              <p id={"ukegruppe-" + g.start} className="mb-3 border-b-2 border-line pb-1 font-display text-lg font-bold text-ink">
                                {ukeNavn}{g.nokkel.startsWith("ukjent|") ? tr(" · uten oppgitt alder", " · utan angiven ålder", " · no age given", " · ohne Altersangabe") : ""}{" "}
                                <span className="font-sans text-sm font-medium text-muted">· {n} {tilbudOrd(n, locale)}</span>
                              </p>
                            )}
                            {kort(g.liste)}
                          </div>
                        </Fragment>
                      );
                    })}
                  </div>
                );
              }
              return (
                <Fragment key={delIndeks}>
                  {delIndeks === 1 ? midtISlot : null}
                  {innhold}
                </Fragment>
              );
            })}
          </>
        ) : valgtKommuneUtenTilbud ? (
          <div className="rounded-[22px] border-2 border-ink bg-paper-2 p-6" data-tom-kommune>
            <p className="font-display text-lg font-bold text-ink">
              {locale === "sv"
                ? `Inga erbjudanden registrerade i ${kommuneNavnValgt} än.`
                : locale === "en"
                  ? `No camps registered in ${kommuneNavnValgt} yet.`
                  : `Ingen tilbud registrert i ${kommuneNavnValgt} ennå.`}
            </p>
            {naermeste.length ? (
              <div className="mt-4">
                <p className="text-sm font-medium text-ink">
                  {locale === "sv"
                    ? `Kommuner med erbjudanden i ${valgtKommuneInfo?.fylke}:`
                    : locale === "en"
                      ? `Municipalities with camps in ${valgtKommuneInfo?.fylke}:`
                      : `Kommuner med tilbud i ${valgtKommuneInfo?.fylke}:`}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {naermeste.map((k) => (
                    <li key={k.slug}>
                      <a
                        href={naboHref(k.slug)}
                        className="inline-flex min-h-[40px] items-center rounded-full border-2 border-ink bg-card px-4 py-1 font-display text-sm font-semibold text-ink hover:bg-paper"
                      >
                        {k.navn} {fasettTekst(k.tall)}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {tomHjelp}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {valgtKommuneInfo?.skoleruteHref ? (
                <a href={valgtKommuneInfo?.skoleruteHref || undefined} className="font-display text-sm font-bold text-ink underline">
                  {locale === "sv"
                    ? `Se skolkalendern och lovveckorna för ${kommuneNavnValgt}`
                    : locale === "en"
                      ? `See the school calendar and holiday weeks for ${kommuneNavnValgt}`
                      : `Se skoleruta og ferieukene for ${kommuneNavnValgt}`}
                </a>
              ) : null}
              {aktiveFiltre > 0 ? (
                <button type="button" onClick={nullstill} className="btn-outline text-sm">
                  {labels.nullstill}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-[22px] border-2 border-ink bg-paper-2 p-6 text-center">
            <p className="font-display text-lg font-bold text-ink">
              {leirer.length > 0 && aktiveFiltre > 0
                ? tr("Ingen tilbud passer alle valgene dine.", "Inga erbjudanden passar alla dina val.", "No camps match all your filters.", "Keine Angebote passen zu allen Filtern.")
                : tekst.empty}
            </p>
            {tomHjelp}
            {aktiveFiltre > 0 ? (
              <button type="button" onClick={nullstill} className="btn-outline mt-4 text-sm">
                {labels.nullstill}
              </button>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
