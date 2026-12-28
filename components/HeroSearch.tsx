"use client";

import { useEffect, useMemo, useState } from "react";
import { CampCard } from "@/components/CampCard";
import { HolidayIcon } from "@/components/Icons";
import { FERIE_FARGE } from "@/lib/design";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView, SideModell } from "@/lib/katalog";

type KommuneInfo = SideModell["skoleaarKommuner"][number];
type SesongLenke = SideModell["sesongLenker"][number];

const FERIE_STANDARD: Record<"host" | "vinter" | "paske" | "sommer", { nb: string; sv: string; en: string; uke: string }> = {
  host: { nb: "Høstferie", sv: "Höstlov", en: "Autumn break", uke: "41" },
  vinter: { nb: "Vinterferie", sv: "Sportlov", en: "Winter break", uke: "8" },
  paske: { nb: "Påske", sv: "Påsk", en: "Easter", uke: "12–13" },
  sommer: { nb: "Sommerferie", sv: "Sommarlov", en: "Summer", uke: "25–33" },
};

const SESONG_STI: Record<"host" | "vinter" | "paske" | "sommer", string> = {
  vinter: "vinterferie",
  paske: "paskeferie",
  sommer: "sommerleir",
  host: "hostferie",
};

export function HeroSearch({
  leirer,
  tekst,
  locale,
  sesonger,
  skoleaarKommuner,
  etterSok,
}: {
  leirer: CampView[];
  tekst: Copy;
  locale: Locale;
  sesonger: SesongLenke[];
  skoleaarKommuner: KommuneInfo[];
  /** Valgfritt innhold rett etter søket og før «Skoleåret» (Starlink-verveboksen på norsk forside). */
  etterSok?: React.ReactNode;
}) {
  const [kommune, setKommune] = useState("");
  const [ferieEllerUke, setFerieEllerUke] = useState("");
  const [alder, setAlder] = useState("");
  const [visSok, setVisSok] = useState(false);
  const [hydrert, setHydrert] = useState(false);

  // W-003: les ?kommune=...&uke=...&alder=... ved lasting og ved tilbake/fram, slik at delte lenker gjenoppretter søket.
  useEffect(() => {
    const les = () => {
      const params = new URLSearchParams(window.location.search);
      const k = params.get("kommune") || "";
      const u = params.get("uke") || "";
      const a = params.get("alder") || "";
      setKommune(k);
      setAlder(a);
      setFerieEllerUke(u ? `uke:${Number(u)}` : "");
      setVisSok(Boolean(k || u || a));
    };
    les();
    setHydrert(true);
    window.addEventListener("popstate", les);
    return () => window.removeEventListener("popstate", les);
  }, []);

  // Når treff vises på forsiden, legg alle valgte filtre i adressen.
  useEffect(() => {
    if (!hydrert || !visSok) return;
    const params = new URLSearchParams(window.location.search);
    if (kommune) params.set("kommune", kommune);
    else params.delete("kommune");
    if (ferieEllerUke.startsWith("uke:")) params.set("uke", ferieEllerUke.slice(4));
    else params.delete("uke");
    if (alder) params.set("alder", alder);
    else params.delete("alder");
    const q = params.toString();
    const neste = `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`;
    if (neste !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(window.history.state, "", neste);
    }
  }, [hydrert, visSok, kommune, ferieEllerUke, alder]);

  const prefix = locale === "nb" ? "" : `/${locale}`;

  const kommuner = useMemo(() => {
    const sett = new Map<string, string>();
    for (const k of skoleaarKommuner) sett.set(k.slug, k.navn);
    for (const c of leirer) sett.set(c.kommuneSlug, c.kommune);
    return [...sett.entries()].sort((a, b) => a[1].localeCompare(b[1], tekst.htmlLang));
  }, [leirer, skoleaarKommuner, tekst.htmlLang]);

  // W-002: antall tilbud per kommune, slik at kommuner med tilbud kan vises først med antall.
  const antallPerKommune = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of leirer) m.set(c.kommuneSlug, (m.get(c.kommuneSlug) || 0) + 1);
    return m;
  }, [leirer]);
  const kommunerMedTilbud = kommuner.filter(([slug]) => (antallPerKommune.get(slug) || 0) > 0);
  const kommunerUtenTilbud = kommuner.filter(([slug]) => !(antallPerKommune.get(slug) || 0));

  // W-004: ferier uten tilbud (høstferien) tas ikke med i søkeboksen før siden har tilbud.
  const ferieValg = sesonger.filter((s) => s.antall > 0);

  const uker = useMemo(() => {
    const sett = new Set<number>();
    for (const c of leirer) {
      for (const nokkel of c.uker) {
        const nr = Number(nokkel.split("-")[1]);
        if (Number.isInteger(nr)) sett.add(nr);
      }
    }
    return [...sett].sort((a, b) => a - b);
  }, [leirer]);

  const valgtKommuneInfo = useMemo(
    () => skoleaarKommuner.find((k) => k.slug === kommune) || null,
    [skoleaarKommuner, kommune],
  );

  // Nærmeste ferie med tilbud (nå: Vinterferie 2027)
  const nesteSesong = useMemo(() => {
    const medTilbud = sesonger.find((s) => s.antall > 0) || sesonger[0];
    return medTilbud || null;
  }, [sesonger]);

  const nesteSesongKort = useMemo(() => {
    if (!nesteSesong) return [];
    const pref = nesteSesong.navn;
    return leirer
      .filter((c) => c.sesonger.some((s) => s.startsWith(pref)) || c.sesong.startsWith(pref))
      .slice(0, 3);
  }, [leirer, nesteSesong]);

  const treff = useMemo(() => {
    return leirer.filter((c) => {
      if (kommune && c.kommuneSlug !== kommune) return false;
      if (ferieEllerUke) {
        if (ferieEllerUke.startsWith("ferie:")) {
          const f = ferieEllerUke.slice(6);
          if (!c.sesonger.some((s) => s.startsWith(f)) && !c.sesong.startsWith(f)) return false;
        } else if (ferieEllerUke.startsWith("uke:")) {
          const u = Number(ferieEllerUke.slice(4));
          if (!c.uker.some((nokkel) => Number(nokkel.split("-")[1]) === u)) return false;
        }
      }
      if (alder) {
        const a = Number(alder);
        const ok = c.aldre.some((r) => {
          if (r.fra == null && r.til == null) return false;
          if (r.fra != null && a < r.fra) return false;
          if (r.til != null && a > r.til) return false;
          return true;
        });
        if (!ok) return false;
      }
      return true;
    });
  }, [leirer, kommune, ferieEllerUke, alder]);

  function sendSok(e: React.FormEvent) {
    e.preventDefault();
    if (ferieEllerUke.startsWith("ferie:")) {
      const f = ferieEllerUke.slice(6) as "host" | "vinter" | "paske" | "sommer";
      const params = new URLSearchParams();
      if (kommune) params.set("kommune", kommune);
      if (alder) params.set("alder", alder);
      const q = params.toString();
      window.location.href = `${prefix}/${SESONG_STI[f]}/${q ? `?${q}` : ""}`;
      return;
    }
    if (!visSok) {
      // Ny historikkoppføring, slik at tilbake-knappen går tilbake til forsiden uten søk.
      const params = new URLSearchParams();
      if (kommune) params.set("kommune", kommune);
      if (ferieEllerUke.startsWith("uke:")) params.set("uke", ferieEllerUke.slice(4));
      if (alder) params.set("alder", alder);
      const q = params.toString();
      window.history.pushState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}`);
    }
    setVisSok(true);
  }

  const ukeOrd = locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke";
  const ferieEllerUkeLabel = locale === "sv" ? "Lov eller vecka" : locale === "en" ? "Holiday or week" : "Ferie eller uke";
  const visTilbudLabel = locale === "sv" ? "Visa erbjudanden" : locale === "en" ? "Show camps" : "Vis tilbud";
  const skoleaarTittel = locale === "sv" ? "Läsåret 2026/27" : locale === "en" ? "School year 2026/27" : "Skoleåret 2026/27";
  const kommerLabel = locale === "sv" ? "kommer" : locale === "en" ? "soon" : "kommer";
  const nullstillLabel = locale === "sv" ? "Rensa sökning" : locale === "en" ? "Reset search" : "Nullstill søk";

  const antallKommuner = new Set(leirer.map((c) => c.kommuneSlug)).size;
  const standardTekst =
    locale === "sv"
      ? `${leirer.length} erbjudanden i ${antallKommuner} kommuner`
      : locale === "en"
        ? `${leirer.length} camps across ${antallKommuner} municipalities`
        : `${leirer.length} tilbud i ${antallKommuner} kommuner`;

  // W-003: telleren følger valgene live.
  const antallTekst = (() => {
    if (!kommune && !ferieEllerUke && !alder) return standardTekst;
    const n = treff.length;
    const kommuneNavn = kommune ? kommuner.find(([slug]) => slug === kommune)?.[1] || kommune : "";
    const tilbudOrd =
      locale === "sv" ? (n === 1 ? "erbjudande" : "erbjudanden") : locale === "en" ? (n === 1 ? "camp" : "camps") : "tilbud";
    const deler: string[] = [];
    if (kommuneNavn) deler.push(locale === "en" ? `in ${kommuneNavn}` : `i ${kommuneNavn}`);
    if (ferieEllerUke.startsWith("ferie:")) {
      const f = ferieEllerUke.slice(6) as "host" | "vinter" | "paske" | "sommer";
      const navn = FERIE_STANDARD[f]?.[locale] || "";
      if (f === "sommer") deler.push(locale === "sv" ? "på sommaren" : locale === "en" ? "in summer" : "i sommerferien");
      else if (f === "paske") deler.push(locale === "sv" ? "i påsken" : locale === "en" ? "at Easter" : "i påsken");
      else deler.push(locale === "en" ? `in the ${navn.toLowerCase()}` : `i ${navn.toLowerCase()}n`);
    } else if (ferieEllerUke.startsWith("uke:")) {
      deler.push(`${locale === "sv" ? "vecka" : locale === "en" ? "week" : "uke"} ${ferieEllerUke.slice(4)}`);
    }
    if (alder) deler.push(locale === "sv" ? `för ${alder} år` : locale === "en" ? `for age ${alder}` : `for ${alder} år`);
    return `${n} ${tilbudOrd}${deler.length ? " " + deler.join(" ") : ""}`;
  })();

  const ferieRekkefolge: ("host" | "vinter" | "paske" | "sommer")[] = ["host", "vinter", "paske", "sommer"];

  return (
    <div>
      {/* Søkeboks rett under overskriften (marine skygge 7px 7px 0) */}
      <form
        id="sok"
        onSubmit={sendSok}
        className="panel-marine relative z-10 mt-7 grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1fr_1fr_140px_auto] lg:items-end"
      >
        <div className="grid gap-1.5">
          <label htmlFor="hero-kommune" className="font-display text-sm font-semibold text-ink">
            {tekst.filters.place}
          </label>
          <select
            id="hero-kommune"
            className="input-playful"
            value={kommune}
            onChange={(e) => setKommune(e.target.value)}
          >
            <option value="">{tekst.filters.all}</option>
            <optgroup label={locale === "sv" ? "Kommuner med erbjudanden" : locale === "en" ? "Municipalities with camps" : "Kommuner med tilbud"}>
              {kommunerMedTilbud.map(([slug, navn]) => (
                <option key={slug} value={slug}>
                  {navn} ({antallPerKommune.get(slug)})
                </option>
              ))}
            </optgroup>
            <optgroup label={locale === "sv" ? "Inga erbjudanden än" : locale === "en" ? "No camps yet" : "Ingen tilbud ennå"}>
              {kommunerUtenTilbud.map(([slug, navn]) => (
                <option key={slug} value={slug}>
                  {navn}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="hero-ferie" className="font-display text-sm font-semibold text-ink">
            {ferieEllerUkeLabel}
          </label>
          <select
            id="hero-ferie"
            className="input-playful"
            value={ferieEllerUke}
            onChange={(e) => setFerieEllerUke(e.target.value)}
          >
            <option value="">{tekst.filters.all}</option>
            <optgroup label={tekst.seasonsTitle}>
              {ferieValg.map((s) => (
                <option key={s.href} value={`ferie:${s.navn}`}>
                  {s.label}
                </option>
              ))}
            </optgroup>
            <optgroup label={tekst.filters.week}>
              {uker.map((u) => (
                <option key={u} value={`uke:${u}`}>
                  {ukeOrd} {u}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="hero-alder" className="font-display text-sm font-semibold text-ink">
            {tekst.filters.age}
          </label>
          <input
            id="hero-alder"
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

        <button type="submit" className="btn-primary w-full text-base sm:col-span-2 lg:col-span-1 lg:w-auto lg:px-7">
          {visTilbudLabel}
        </button>
      </form>

      <p className="mt-3 text-sm font-medium text-muted">{antallTekst}</p>

      {/* Søkeresultater når brukeren søker direkte på forsiden */}
      {visSok ? (
        <section className="mt-10" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-bold text-ink sm:text-[28px]">
              {tekst.filters.count.replace("{n}", String(treff.length))}
            </h2>
            <button
              type="button"
              onClick={() => {
                setKommune("");
                setFerieEllerUke("");
                setAlder("");
                setVisSok(false);
                const params = new URLSearchParams(window.location.search);
                params.delete("kommune");
                params.delete("uke");
                params.delete("alder");
                const q = params.toString();
                window.history.replaceState(window.history.state, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
              }}
              className="btn-outline text-sm"
            >
              {nullstillLabel}
            </button>
          </div>
          {treff.length ? (
            <div className="camp-grid mt-5">
              {treff.slice(0, 12).map((camp) => (
                <CampCard key={camp.id} camp={camp} tekst={tekst} />
              ))}
            </div>
          ) : (
            <p className="mt-4 text-base text-muted">{tekst.empty}</p>
          )}
        </section>
      ) : null}

      {etterSok}

      {/* «Skoleåret 2026/27»: fire ferieblokker i hver sin farge */}
      <section className="mt-[52px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-[24px] font-bold text-ink sm:text-[30px]">{skoleaarTittel}</h2>
          {valgtKommuneInfo ? (
            <p className="text-sm font-medium text-muted">
              {valgtKommuneInfo.navn} ·{" "}
              <a href={valgtKommuneInfo.href} className="font-semibold text-ink underline">
                {tekst.holidayHeading}
              </a>
            </p>
          ) : null}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {ferieRekkefolge.map((navn) => {
            const info = FERIE_STANDARD[navn];
            const sesong = sesonger.find((s) => s.navn === navn);
            const ukeTekst = valgtKommuneInfo?.[navn] || info.uke;
            const href = sesong?.href || `${prefix}/${SESONG_STI[navn]}/`;
            const tom = navn === "host" && (sesong?.antall ?? 0) === 0;
            const linkHref = kommune ? `${href}?kommune=${encodeURIComponent(kommune)}` : href;
            return (
              <a
                key={navn}
                href={linkHref}
                className="ferie-blokk flex min-h-[112px] flex-col justify-between p-4 text-ink no-underline sm:p-5"
                style={{ backgroundColor: FERIE_FARGE[navn] }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-base font-bold sm:text-lg">{info[locale]}</span>
                  <HolidayIcon navn={navn} className="hidden h-7 w-7 shrink-0 sm:block" />
                </div>
                <div className="mt-3">
                  <p className="font-display text-[22px] font-bold leading-tight text-ink sm:text-[26px]">
                    {ukeOrd} {ukeTekst}
                  </p>
                  {tom ? (
                    <span className="mt-1 inline-block rounded-full border border-ink bg-card/80 px-2.5 py-0.5 text-xs font-semibold text-ink">
                      {kommerLabel}
                    </span>
                  ) : null}
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Neste ferie (kun den nærmeste ferien vises på forsiden: tre kort + «Se alle») */}
      {nesteSesong && nesteSesongKort.length ? (
        <section className="mt-[52px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-bold text-ink sm:text-[30px]">{nesteSesong.label}</h2>
            <a href={nesteSesong.href} className="btn-outline text-sm">
              {tekst.seeAll}
            </a>
          </div>
          <div className="camp-grid mt-5">
            {nesteSesongKort.map((camp) => (
              <CampCard key={camp.id} camp={camp} tekst={tekst} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
