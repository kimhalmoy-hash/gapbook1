"use client";

import { useEffect, useMemo, useState } from "react";
import { CampCard } from "@/components/CampCard";
import { statusMerke, typeFarge, typeGruppeNokkel, typeVisningsNavn } from "@/lib/design";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView } from "@/lib/katalog";

type Sortering = "uke" | "pris" | "alder";

export function HolidayFilterView({
  leirer,
  tekst,
  locale,
  midtISlot,
}: {
  leirer: CampView[];
  tekst: Copy;
  locale: Locale;
  midtISlot?: React.ReactNode;
}) {
  const [kommune, setKommune] = useState("");
  const [uke, setUke] = useState("");
  const [alder, setAlder] = useState("");
  const [valgteTyper, setValgteTyper] = useState<string[]>([]);
  const [kunApen, setKunApen] = useState(false);
  const [sortering, setSortering] = useState<Sortering>("uke");
  const [filterApenMobil, setFilterApenMobil] = useState(false);
  const [hydrert, setHydrert] = useState(false);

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
    return [...sett.entries()].sort((a, b) => a[1].localeCompare(b[1], tekst.htmlLang));
  }, [leirer, tekst.htmlLang]);

  const uker = useMemo(() => {
    const sett = new Set<number>();
    for (const c of leirer) {
      for (const nokkel of c.uker) {
        const nr = Number(nokkel.split("-")[1]);
        if (Number.isInteger(nr)) sett.add(nr);
      }
      if (c.fjoraarsUker) {
        for (const nr of c.fjoraarsUker) if (Number.isInteger(nr)) sett.add(nr);
      }
    }
    return [...sett].sort((a, b) => a - b);
  }, [leirer]);

  const typer = useMemo(() => {
    const sett = new Map<string, { nokkel: string; label: string; farge: string }>();
    for (const c of leirer) {
      const nokkel = typeGruppeNokkel(c.typeSlug);
      if (!sett.has(nokkel)) {
        sett.set(nokkel, {
          nokkel,
          label: typeVisningsNavn(c.typeSlug, c.typeLabel, locale),
          farge: typeFarge(c.typeSlug),
        });
      }
    }
    return [...sett.values()].sort((a, b) => a.label.localeCompare(b.label, tekst.htmlLang));
  }, [leirer, locale, tekst.htmlLang]);

  const filtrert = useMemo(() => {
    const ut = leirer.filter((c) => {
      if (kommune && c.kommuneSlug !== kommune) return false;
      if (uke) {
        const uNr = Number(uke);
        const harUke =
          c.uker.some((nokkel) => Number(nokkel.split("-")[1]) === uNr) ||
          Boolean(c.fjoraarsUker?.includes(uNr));
        if (!harUke) return false;
      }
      if (alder) {
        const a = Number(alder);
        const treff = c.aldre.some((r) => {
          if (r.fra == null && r.til == null) return false;
          if (r.fra != null && a < r.fra) return false;
          if (r.til != null && a > r.til) return false;
          return true;
        });
        if (!treff) return false;
      }
      if (valgteTyper.length) {
        const gruppe = typeGruppeNokkel(c.typeSlug);
        if (!valgteTyper.includes(gruppe) && !valgteTyper.includes(c.typeSlug)) return false;
      }
      if (kunApen) {
        if (statusMerke(c, locale).kode !== "apen") return false;
      }
      return true;
    });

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
      kopi.sort((a, b) => {
        const da = a.datoFra || "9999";
        const db = b.datoFra || "9999";
        return da.localeCompare(db) || a.tittel.localeCompare(b.tittel, tekst.htmlLang);
      });
    }
    return kopi;
  }, [leirer, kommune, uke, alder, valgteTyper, kunApen, sortering, locale, tekst.htmlLang]);

  const aktiveFiltre =
    (kommune ? 1 : 0) + (uke ? 1 : 0) + (alder ? 1 : 0) + valgteTyper.length + (kunApen ? 1 : 0);

  function toggleType(nokkel: string) {
    setValgteTyper((prev) => (prev.includes(nokkel) ? prev.filter((x) => x !== nokkel) : [...prev, nokkel]));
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
    filter: locale === "sv" ? "Filter" : locale === "en" ? "Filters" : "Filter",
    uke: locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke",
    alder: locale === "sv" ? "Barnets ålder" : locale === "en" ? "Child's age" : "Barnets alder",
    type: locale === "sv" ? "Typ av aktivitet" : locale === "en" ? "Activity type" : "Type aktivitet",
    kunApen: locale === "sv" ? "Endast öppen anmälan" : locale === "en" ? "Open registration only" : "Kun åpen påmelding",
    sorter: locale === "sv" ? "Sortera" : locale === "en" ? "Sort by" : "Sorter",
    sortUke: locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke",
    sortPris: locale === "sv" ? "Lägsta pris" : locale === "en" ? "Lowest price" : "Laveste pris",
    sortAlder: locale === "sv" ? "Ålder" : locale === "en" ? "Age" : "Alder",
    nullstill: locale === "sv" ? "Rensa filter" : locale === "en" ? "Reset filters" : "Nullstill filter",
  };

  const filterPanel = (
    <aside className="rounded-[22px] border-[2.5px] border-ink bg-card p-5" aria-label={labels.filter}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold text-ink">{labels.filter}</h2>
        {aktiveFiltre > 0 ? (
          <button type="button" onClick={nullstill} className="text-xs font-semibold text-ink underline">
            {labels.nullstill}
          </button>
        ) : null}
      </div>

      {/* Kommune */}
      {kommuner.length > 1 ? (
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
            <option value="">{tekst.filters.all}</option>
            {kommuner.map(([slug, navn]) => (
              <option key={slug} value={slug}>
                {navn}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Uke (runde knapper med aria-pressed, valgt uke i marine) */}
      {uker.length > 0 ? (
        <fieldset className="mt-5">
          <legend className="font-display text-sm font-semibold text-ink">{labels.uke}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {uker.map((u) => {
              const valgt = uke === String(u);
              return (
                <button
                  key={u}
                  type="button"
                  aria-pressed={valgt}
                  onClick={() => setUke(valgt ? "" : String(u))}
                  className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-2 border-ink px-3 font-display text-sm font-semibold transition-colors ${
                    valgt ? "bg-ink text-white" : "bg-paper text-ink hover:bg-paper-2"
                  }`}
                >
                  {u}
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
        />
      </div>

      {/* Type aktivitet (avkrysning med fargeprikk i typefargen) */}
      {typer.length > 1 ? (
        <fieldset className="mt-5">
          <legend className="font-display text-sm font-semibold text-ink">{labels.type}</legend>
          <div className="mt-2 grid gap-1">
            {typer.map((t) => {
              const id = `filter-type-${t.nokkel}`;
              const checked = valgteTyper.includes(t.nokkel);
              return (
                <label
                  key={t.nokkel}
                  htmlFor={id}
                  className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-[12px] px-1.5 text-sm text-ink hover:bg-paper"
                >
                  <input
                    id={id}
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleType(t.nokkel)}
                    className="h-4 w-4 shrink-0 accent-ink"
                  />
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full border-[1.5px] border-ink"
                    style={{ backgroundColor: t.farge }}
                    aria-hidden="true"
                  />
                  <span>{t.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {/* Kun åpen påmelding */}
      <div className="dashed-divider mt-5 pt-4">
        <label htmlFor="filter-apen" className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
          <input
            id="filter-apen"
            type="checkbox"
            checked={kunApen}
            onChange={(e) => setKunApen(e.target.checked)}
            className="h-4 w-4 shrink-0 accent-ink"
          />
          <span>{labels.kunApen}</span>
        </label>
      </div>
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
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="font-display text-lg font-bold text-ink" aria-live="polite">
            {tekst.filters.count.replace("{n}", String(filtrert.length))}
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
            {midtISlot && aktiveFiltre === 0 && filtrert.length > 6 ? (
              <>
                <div className="camp-grid">
                  {filtrert.slice(0, 6).map((camp) => (
                    <CampCard key={camp.id} camp={camp} tekst={tekst} />
                  ))}
                </div>
                {midtISlot}
                <div className="camp-grid">
                  {filtrert.slice(6).map((camp) => (
                    <CampCard key={camp.id} camp={camp} tekst={tekst} />
                  ))}
                </div>
              </>
            ) : (
              <div className="camp-grid">
                {filtrert.map((camp) => (
                  <CampCard key={camp.id} camp={camp} tekst={tekst} />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="rounded-[22px] border-2 border-ink bg-paper-2 p-6 text-center">
            <p className="font-display text-lg font-bold text-ink">{tekst.empty}</p>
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
