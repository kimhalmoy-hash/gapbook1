"use client";

import { useEffect, useMemo, useState } from "react";
import { CampCard } from "@/components/CampCard";
import { HolidayIcon } from "@/components/Icons";
import { FERIE_FARGE } from "@/lib/design";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView, SideModell } from "@/lib/katalog";
import { sorterEtterUke } from "@/lib/sortering.mjs";
import { alderHjelp, alderStatus, erForventetUke, fasettTekst as fasett, filterUker, iSesong, maalForUke, fjernFiltre, passerFilter, tilbudOrd, tomForslag, utenAlderTekst } from "@/lib/filter.mjs";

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
  iDag = "",
}: {
  leirer: CampView[];
  tekst: Copy;
  locale: Locale;
  sesonger: SesongLenke[];
  skoleaarKommuner: KommuneInfo[];
  /** Valgfritt innhold rett etter søket og før «Skoleåret» (Starlink-verveboksen på norsk forside). */
  etterSok?: React.ReactNode;
  iDag?: string;
}) {
  const [kommune, setKommune] = useState("");
  const [ferieEllerUke, setFerieEllerUke] = useState("");
  const [alder, setAlder] = useState("");
  const [visSok, setVisSok] = useState(false);
  const [hydrert, setHydrert] = useState(false);

  // W-014: husk valgene i nettleserhistorikken og i denne økten.
  type LagretSok = { kommune: string; ferieEllerUke: string; alder: string; visSok?: boolean };
  const lagreSok = (vis: boolean) => {
    const verdi: LagretSok = { kommune, ferieEllerUke, alder, visSok: vis };
    try {
      window.history.replaceState({ ...(window.history.state || {}), weekslotSok: verdi }, "");
    } catch {
      // Historikken kan være utilgjengelig; søket skal likevel virke.
    }
    try {
      window.sessionStorage.setItem("weekslot-sok-" + locale, JSON.stringify(verdi));
    } catch {
      // Historikken brukes som reserve hvis øktlagring er blokkert.
    }
  };

  // W-003: les ?kommune=...&uke=...&alder=... ved lasting og ved tilbake/fram, slik at delte lenker gjenoppretter søket.
  useEffect(() => {
    const les = () => {
      const params = new URLSearchParams(window.location.search);
      const k = params.get("kommune") || "";
      const u = params.get("uke") || "";
      const a = params.get("alder") || "";
      if (k || u || a) {
        // Gamle delte forsidelenker blir værende på forsiden og viser alle treff.
        setKommune(k);
        setAlder(a);
        setFerieEllerUke(u ? "uke:" + Number(u) : "");
        setVisSok(true);
        return;
      }
      let lagret: LagretSok | null = window.history.state?.weekslotSok || null;
      if (!lagret) {
        try {
          const raw = window.sessionStorage.getItem("weekslot-sok-" + locale);
          if (raw) lagret = JSON.parse(raw) as LagretSok;
        } catch {
          lagret = null;
        }
      }
      if (lagret && (lagret.kommune || lagret.ferieEllerUke || lagret.alder || lagret.visSok)) {
        setKommune(String(lagret.kommune || ""));
        setAlder(String(lagret.alder || ""));
        setFerieEllerUke(String(lagret.ferieEllerUke || ""));
        setVisSok(Boolean(lagret.visSok));
        return;
      }
      setKommune("");
      setAlder("");
      setFerieEllerUke("");
      setVisSok(false);
    };
    les();
    setHydrert(true);
    const visSide = (e: PageTransitionEvent) => { if (e.persisted) les(); };
    window.addEventListener("popstate", les);
    window.addEventListener("pageshow", visSide);
    return () => {
      window.removeEventListener("popstate", les);
      window.removeEventListener("pageshow", visSide);
    };
  }, [locale]);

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
    sett.delete("flere");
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
    for (const c of leirer) for (const nr of filterUker(c)) sett.add(nr);
    if (ferieEllerUke.startsWith("uke:")) {
      const nr = Number(ferieEllerUke.slice(4));
      if (Number.isInteger(nr)) sett.add(nr);
    }
    return [...sett].sort((a, b) => a - b);
  }, [leirer, ferieEllerUke]);

  const fasettTekst = (v: { kjent: number; ukjent: number }) => fasett(v, locale);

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

  const passer = (c: CampView, k: string, tid: string, a: string) => {
    if (tid.startsWith("ferie:")) {
      if (!iSesong(c, tid.slice(6))) return false;
      return passerFilter(c, { kommune: k, uke: "", alder: a, typer: [], apen: false });
    }
    return passerFilter(c, { kommune: k, uke: tid.startsWith("uke:") ? tid.slice(4) : "", alder: a, typer: [], apen: false });
  };

  const treff = useMemo(() => {
    const ferie = ferieEllerUke.startsWith("ferie:") ? ferieEllerUke.slice(6) : "";
    const f = {
      kommune,
      uke: ferieEllerUke.startsWith("uke:") ? ferieEllerUke.slice(4) : "",
      alder,
      typer: [] as string[],
      apen: false,
    };
    const ut = leirer.filter((c) => (!ferie || iSesong(c, ferie)) && passerFilter(c, f));
    const sortert = ferieEllerUke.startsWith("uke:") ? sorterEtterUke(ut, iDag, ferieEllerUke.slice(4), tekst.htmlLang) : ut;
    if (!alder) return sortert;
    return [
      ...sortert.filter((c) => alderStatus(c, alder) !== "ukjent"),
      ...sortert.filter((c) => alderStatus(c, alder) === "ukjent"),
    ];
  }, [leirer, kommune, ferieEllerUke, alder, iDag, tekst.htmlLang]);

  type Tall = { kjent: number; ukjent: number };
  const heroTall = (() => {
    const k = new Map<string, Tall>();
    const t = new Map<string, Tall>();
    const alleK: Tall = { kjent: 0, ukjent: 0 };
    const alleT: Tall = { kjent: 0, ukjent: 0 };
    const legg = (v: Tall, u: boolean) => { if (u) v.ukjent++; else v.kjent++; };
    const ok = (m: Map<string, Tall>, key: string, u: boolean) => {
      let v = m.get(key);
      if (!v) { v = { kjent: 0, ukjent: 0 }; m.set(key, v); }
      legg(v, u);
    };
    for (const c of leirer) {
      const u = alderStatus(c, alder) === "ukjent";
      if (passer(c, "", ferieEllerUke, alder)) {
        ok(k, c.kommuneSlug, u);
        legg(alleK, u);
      }
      if (passer(c, kommune, "", alder)) {
        legg(alleT, u);
        for (const n of filterUker(c)) ok(t, "uke:" + n, u);
        for (const s of ferieValg) if (passer(c, kommune, "ferie:" + s.navn, alder)) ok(t, "ferie:" + s.navn, u);
      }
    }
    const hent = (m: Map<string, Tall>, key: string): Tall => m.get(key) || { kjent: 0, ukjent: 0 };
    return { k, t, alleK, alleT, hent };
  })();
  const ukjente = alder ? treff.filter((c) => alderStatus(c, alder) === "ukjent").length : 0;
  const bekreftede = treff.length - ukjente;
  const erTom = (v: Tall) => v.kjent + v.ukjent === 0;

  function sendSok(e: React.FormEvent) {
    e.preventDefault();
    if (ferieEllerUke.startsWith("ferie:")) {
      const f = ferieEllerUke.slice(6) as "host" | "vinter" | "paske" | "sommer";
      const params = new URLSearchParams();
      if (kommune) params.set("kommune", kommune);
      if (alder) params.set("alder", alder);
      const q = params.toString();
      lagreSok(visSok);
      window.location.href = prefix + "/" + SESONG_STI[f] + "/" + (q ? "?" + q : "");
      return;
    }
    if (ferieEllerUke.startsWith("uke:")) {
      const u = ferieEllerUke.slice(4);
      const maal = maalForUke(leirer, kommune, u, alder, sesonger);
      if (maal.href) {
        const params = new URLSearchParams();
        if (kommune) params.set("kommune", kommune);
        params.set("uke", u);
        if (alder) params.set("alder", alder);
        lagreSok(visSok);
        window.location.href = maal.href + "?" + params.toString();
        return;
      }
    }
    if (!visSok) {
      // Ny historikkoppføring, slik at tilbake-knappen går tilbake til forsiden uten søk.
      const params = new URLSearchParams();
      if (kommune) params.set("kommune", kommune);
      if (ferieEllerUke.startsWith("uke:")) params.set("uke", ferieEllerUke.slice(4));
      if (alder) params.set("alder", alder);
      const q = params.toString();
      window.history.pushState(null, "", window.location.pathname + (q ? "?" + q : ""));
    }
    setVisSok(true);
  }

  const ukeOrd = locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke";
  const ferieEllerUkeLabel = locale === "sv" ? "Lov eller vecka" : locale === "en" ? "Holiday or week" : "Ferie eller uke";
  const visTilbudLabel = locale === "sv" ? "Visa erbjudanden" : locale === "en" ? "Show camps" : "Vis tilbud";
  const skoleaarTittel = locale === "sv" ? "Läsåret 2026/27" : locale === "en" ? "School year 2026/27" : "Skoleåret 2026/27";
  const kommerLabel = locale === "sv" ? "kommer" : locale === "en" ? "soon" : "kommer";
  const nullstillLabel = locale === "sv" ? "Rensa sökning" : locale === "en" ? "Reset search" : "Nullstill søk";

  const antallKommuner = new Set(leirer.map((c) => c.kommuneSlug).filter((k) => k !== "flere")).size;
  const standardTekst =
    locale === "sv"
      ? `${leirer.length} erbjudanden i ${antallKommuner} kommuner`
      : locale === "en"
        ? `${leirer.length} camps across ${antallKommuner} municipalities`
        : `${leirer.length} tilbud i ${antallKommuner} kommuner`;

  // W-003: telleren følger valgene live.
  const antallTekst = (() => {
    if (!kommune && !ferieEllerUke && !alder) return standardTekst;
    const n = bekreftede;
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
    return `${n} ${tilbudOrd}${deler.length ? " " + deler.join(" ") : ""}${alder && ukjente ? " + " + utenAlderTekst(ukjente, locale) : ""}`;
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
            <option value="">{tekst.filters.all} {fasettTekst(heroTall.alleK)}</option>
            <optgroup label={locale === "sv" ? "Kommuner med erbjudanden" : locale === "en" ? "Municipalities with camps" : "Kommuner med tilbud"}>
              {kommunerMedTilbud.map(([slug, navn]) => {
                const tall = heroTall.hent(heroTall.k, slug);
                return (
                  <option key={slug} value={slug} disabled={erTom(tall) && kommune !== slug}>
                    {navn + " " + fasettTekst(tall)}
                  </option>
                );
              })}
            </optgroup>
            <optgroup label={locale === "sv" ? "Inga erbjudanden än" : locale === "en" ? "No camps yet" : "Ingen tilbud ennå"}>
              {kommunerUtenTilbud.map(([slug, navn]) => (
                <option key={slug} value={slug}>
                  {navn} (0)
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
            <option value="">{tekst.filters.all} {fasettTekst(heroTall.alleT)}</option>
            <optgroup label={tekst.seasonsTitle}>
              {ferieValg.map((s) => {
                const val = "ferie:" + s.navn;
                const tall = heroTall.hent(heroTall.t, val);
                return (
                  <option key={s.href} value={val} disabled={erTom(tall) && ferieEllerUke !== val}>
                    {s.label} {fasettTekst(tall)}
                  </option>
                );
              })}
            </optgroup>
            <optgroup label={tekst.filters.week}>
              {uker.map((u) => {
                const val = "uke:" + u;
                const tall = heroTall.hent(heroTall.t, val);
                return (
                  <option key={u} value={val} disabled={erTom(tall) && ferieEllerUke !== val}>
                    {ukeOrd} {u} {fasettTekst(tall)}
                  </option>
                );
              })}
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
            aria-describedby="hero-alder-hjelp"
          />
        </div>

        <button type="submit" className="btn-primary w-full text-base sm:col-span-2 lg:col-span-1 lg:w-auto lg:px-7">
          {visTilbudLabel}
        </button>
      </form>

      <p id="hero-alder-hjelp" className="mt-3 text-sm text-muted">
        <span className="font-semibold">{tekst.filters.age}:</span> {alderHjelp(locale)}
        {alder
          ? locale === "sv"
            ? " I listorna betyder (2 + 3 utan ålder) 2 träffar för åldern och 3 utan angiven ålder."
            : locale === "en"
              ? " In the lists, (2 + 3 no age given) means 2 matches for the age and 3 without a specified age."
              : " I listene betyr (2 + 3 uten alder) 2 treff for alderen og 3 uten oppgitt alder."
          : ""}
      </p>
      <p className="mt-2 text-sm font-medium text-muted" aria-live="polite">{antallTekst}</p>
      {(() => {
        const u = ferieEllerUke.startsWith("uke:") ? ferieEllerUke.slice(4) : "";
        if (!u) return null;
        const forventet = treff.filter((c) => erForventetUke(c, u)).length;
        const maal = maalForUke(leirer, kommune, u, alder, sesonger);
        const flere = !maal.href && maal.sesonger.length > 1;
        if (!forventet && !flere) return null;
        const params = new URLSearchParams();
        if (kommune) params.set("kommune", kommune);
        params.set("uke", u);
        if (alder) params.set("alder", alder);
        return (
          <div className="mt-1 text-sm text-muted" data-uke-merknad>
            {forventet > 0 ? (
              <p>
                {locale === "sv"
                  ? "Inkluderar " + forventet + " erbjudanden med förväntad vecka " + u + ", utifrån förra årets upplägg. Kolla med arrangören."
                  : locale === "en"
                    ? "Includes " + forventet + (forventet === 1 ? " camp" : " camps") + " with expected week " + u + ", based on last year. Check with the organiser."
                    : "Inkluderer " + forventet + " tilbud med forventet uke " + u + ", basert på fjorårets opplegg. Sjekk hos arrangøren."}
              </p>
            ) : null}
            {flere ? (
              <p className="mt-1">
                {locale === "sv" ? "Veckan finns i flera lov. Se alla träffar här eller gå till: " : locale === "en" ? "This week occurs in several holidays. See all matches here or go to: " : "Uka finnes i flere ferier. Se alle treffene her eller gå til: "}
                {sesonger.filter((s) => maal.sesonger.includes(s.navn)).map((s, i) => (
                  <span key={s.href}>
                    {i > 0 ? ", " : ""}
                    <a className="font-semibold text-ink underline" href={s.href + "?" + params.toString()} onClick={() => lagreSok(visSok)}>{s.label}</a>
                  </span>
                ))}
              </p>
            ) : null}
          </div>
        );
      })()}

      {/* Søkeresultater når brukeren søker direkte på forsiden */}
      {visSok ? (
        <section className="mt-10" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-[24px] font-bold text-ink sm:text-[28px]">
              {alder
                ? (locale === "sv" ? bekreftede + " träffar för " + alder + " år" : locale === "en" ? bekreftede + (bekreftede === 1 ? " match" : " matches") + " for age " + alder : bekreftede + " treff for " + alder + " år") +
                  (ukjente ? " + " + utenAlderTekst(ukjente, locale) : "")
                : tekst.filters.count.replace("{n}", String(treff.length))}
            </h2>
            <button
              type="button"
              onClick={() => {
                setKommune("");
                setFerieEllerUke("");
                setAlder("");
                setVisSok(false);
                try {
                  window.sessionStorage.removeItem("weekslot-sok-" + locale);
                } catch {
                  // Øktlagring kan være blokkert.
                }
                if (window.history.state?.weekslotSok) {
                  const rest = { ...window.history.state };
                  delete rest.weekslotSok;
                  window.history.replaceState(rest, "");
                }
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
                <CampCard key={camp.id} camp={camp} tekst={tekst} alderFilter={alder} ukeFilter={ferieEllerUke.startsWith("uke:") ? ferieEllerUke.slice(4) : ""} />
              ))}
            </div>
          ) : (
            <div className="mt-4" data-tom-filter>
              <p className="text-base text-muted">
                {(kommune ? antallPerKommune.get(kommune) || 0 : leirer.length) > 0 && (kommune || ferieEllerUke || alder)
                  ? (locale === "sv" ? "Inga erbjudanden passar alla dina val." : locale === "en" ? "No camps match all your filters." : "Ingen tilbud passer alle valgene dine.")
                  : tekst.empty}
              </p>
              {(() => {
                const tr = (nb: string, sv: string, en: string) => (locale === "sv" ? sv : locale === "en" ? en : nb);
                const ferie = ferieEllerUke.startsWith("ferie:") ? ferieEllerUke.slice(6) : "";
                const tidNavn = ferie
                  ? sesonger.find((s) => "ferie:" + s.navn === ferieEllerUke)?.label || ferie
                  : ukeOrd + " " + ferieEllerUke.slice(4);
                const kommuneNavn = kommuner.find(([slug]) => slug === kommune)?.[1] || kommune;
                const felter: string[] = [];
                if (kommune) felter.push(tr("Kommune", "Kommun", "Municipality") + ": " + kommuneNavn);
                if (ferieEllerUke) felter.push((ferie ? tr("Ferie", "Lov", "Holiday") : ukeOrd) + ": " + (ferie ? tidNavn : ferieEllerUke.slice(4)));
                if (alder) felter.push(tr("Alder", "Ålder", "Age") + ": " + alder);
                if (!felter.length) return null;

                // En hel ferie håndteres som et tidsfilter som beholdes eller fjernes.
                const f = { kommune, uke: ferie ? "ferie:" + ferie : ferieEllerUke.startsWith("uke:") ? ferieEllerUke.slice(4) : "", alder, typer: [] as string[], apen: false };
                const forslag = (() => {
                  if (!ferie) return tomForslag(leirer, f);
                  // Behold ferien ved å søke etter kombinasjoner blant dens tilbud, og sammenlign med å fjerne ferien.
                  const iFerien = leirer.filter((c) => iSesong(c, ferie));
                  const ut: ReturnType<typeof tomForslag<CampView>> = [];
                  const aktive = [kommune ? "kommune" : "", "uke", alder ? "alder" : ""].filter(Boolean) as string[];
                  for (let mask = 1; mask < (1 << aktive.length); mask++) {
                    const fjernet = aktive.filter((_, i) => mask & (1 << i));
                    const ny = fjernFiltre(f, fjernet);
                    const kilde = ny.uke ? iFerien : leirer.filter((c) => passerFilter(c, ny));
                    const treffNy = ny.uke ? kilde.filter((c) => passerFilter(c, { ...ny, uke: "" })) : kilde;
                    if (!treffNy.length) continue;
                    const ukjent = ny.alder ? treffNy.filter((c) => alderStatus(c, ny.alder) === "ukjent").length : 0;
                    ut.push({ fjernet, f: ny, kjent: treffNy.length - ukjent, ukjent, antall: treffNy.length });
                  }
                  ut.sort((a, b) => a.fjernet.length - b.fjernet.length || Number(a.fjernet.includes("kommune")) - Number(b.fjernet.includes("kommune")));
                  const min = ut[0]?.fjernet.length || 0;
                  const lokale = kommune ? ut.filter((v) => !v.fjernet.includes("kommune")) : [];
                  const valgt = ut.filter((v) => v.fjernet.length === min);
                  if (lokale.length && !valgt.some((v) => !v.fjernet.includes("kommune")) && ferie) {
                    const ekstra = lokale.filter((v) => v.fjernet.length === lokale[0].fjernet.length);
                    return [...ekstra, ...valgt].slice(0, 4);
                  }
                  return valgt;
                })();

                const detalj = (v: { kjent: number; ukjent: number }) =>
                  v.ukjent ? " (" + (v.kjent ? v.kjent + " " + tr("med bekreftet alder", "med bekräftad ålder", "with confirmed age") + ", " : "") + utenAlderTekst(v.ukjent, locale) + ")" : "";

                return (
                  <>
                    <p className="mt-2 text-sm text-ink">
                      {tr("Valgene som gir null treff", "Valen som ger noll träffar", "Filters that give no matches")}:{" "}
                      <strong>{felter.join(" · ")}</strong>
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {forslag.filter((v) => v.antall > 0).map((v) => {
                        let tekstKnapp: string;
                        if (v.fjernet.length === 1) {
                          const k = v.fjernet[0];
                          const navn = k === "kommune" ? kommuneNavn : k === "uke" ? tidNavn : tr("alder " + alder + " år", "ålder " + alder + " år", "age " + alder);
                          tekstKnapp = tr("Fjern", "Ta bort", "Remove") + " " + navn + " → " + v.antall + " " + tilbudOrd(v.antall, locale) + detalj(v);
                        } else {
                          const deler = [v.antall + " " + tilbudOrd(v.antall, locale)];
                          if (v.f.uke.startsWith("ferie:")) deler.push("(" + tidNavn + ")");
                          else if (v.f.uke) deler.push(locale === "en" ? "in week " + v.f.uke : locale === "sv" ? "vecka " + v.f.uke : "i uke " + v.f.uke);
                          if (v.f.alder) deler.push(tr("for ", "för ", "for age ") + v.f.alder + (locale === "en" ? "" : " år"));
                          const sted = v.f.kommune ? kommuneNavn : tr("Alle kommuner", "Alla kommuner", "All municipalities");
                          tekstKnapp = sted + tr(" har ", " har ", " has ") + deler.join(" ") + detalj(v) + ". " + (v.antall === 1 ? tr("Vis det.", "Visa det.", "Show it.") : tr("Vis dem.", "Visa dem.", "Show them."));
                        }
                        return (
                          <button
                            key={v.fjernet.join(",")}
                            type="button"
                            className="btn-outline text-sm"
                            onClick={() => {
                              setKommune(v.f.kommune);
                              setFerieEllerUke(v.f.uke ? (v.f.uke.startsWith("ferie:") ? v.f.uke : "uke:" + v.f.uke) : "");
                              setAlder(v.f.alder);
                            }}
                          >
                            {tekstKnapp}
                          </button>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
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
            const host = navn === "host" ? sesong?.host2027 : undefined;
            const ukeTekst = host
              ? kommune
                ? host.kommuner[kommune] || ""
                : host.uker
              : valgtKommuneInfo?.[navn] || info.uke;
            const href = sesong?.href || `${prefix}/${SESONG_STI[navn]}/`;
            const tom = navn === "host" && !host && (sesong?.antall ?? 0) === 0;
            const linkHref = kommune ? `${href}?kommune=${encodeURIComponent(kommune)}` : href;
            return (
              <a
                key={navn}
                href={linkHref}
                onClick={() => { if (kommune || ferieEllerUke || alder) lagreSok(visSok); }}
                className="ferie-blokk flex min-h-[112px] flex-col justify-between p-4 text-ink no-underline sm:p-5"
                style={{ backgroundColor: FERIE_FARGE[navn] }}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-display text-base font-bold sm:text-lg">{info[locale]}{host ? " " + host.aar : ""}</span>
                  <HolidayIcon navn={navn} className="hidden h-7 w-7 shrink-0 sm:block" />
                </div>
                <div className="mt-3">
                  {host && !ukeTekst ? (
                    <p className="font-display text-base font-bold leading-tight text-ink sm:text-lg">
                      {locale === "sv" ? "Inte fastställt än" : locale === "en" ? "Not set yet" : "Ikke fastsatt ennå"}
                    </p>
                  ) : (
                    <p className="font-display text-[22px] font-bold leading-tight text-ink sm:text-[26px]">
                      {host && !kommune && /\D/.test(ukeTekst) ? (locale === "en" ? "Weeks" : locale === "sv" ? "Veckor" : "Uker") : ukeOrd} {ukeTekst}
                    </p>
                  )}
                  {host && !kommune && ukeTekst ? (
                    <p className="mt-1 text-xs font-medium text-ink">
                      {locale === "sv" ? "Varierar mellan kommuner" : locale === "en" ? "Varies by municipality" : "Varierer mellom kommuner"}
                    </p>
                  ) : null}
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
