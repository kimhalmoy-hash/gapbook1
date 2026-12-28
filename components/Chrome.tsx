"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "@/components/Icons";
import { utgiverTekst } from "@/lib/design";
import type { Copy, Locale } from "@/lib/i18n";

export function SetLang({ locale }: { locale: string }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}

export type LandValg = {
  overskrift: string;
  lukket: string;
  land: { kode: string; navn: string; lenker: { label: string; href: string; aktiv: boolean }[] }[];
};

export function Landvelger({ valg, kompakt = false, mork = false }: { valg: LandValg; kompakt?: boolean; mork?: boolean }) {
  const liste = (
    <ul className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
      {valg.land.map((land) => (
        <li key={land.kode} className="flex flex-wrap items-center gap-2">
          <span className={mork ? "font-medium text-white/75" : "font-medium text-muted"}>{land.navn}:</span>
          <span className="flex flex-wrap gap-1.5">
            {land.lenker.map((lenke) =>
              lenke.aktiv ? (
                <a
                  key={lenke.href}
                  href={lenke.href}
                  aria-current="true"
                  className={
                    mork
                      ? "inline-flex min-h-[36px] items-center rounded-full bg-sun px-3 py-1 font-display font-semibold text-ink"
                      : "inline-flex min-h-[36px] items-center rounded-full bg-ink px-3 py-1 font-display font-semibold text-white"
                  }
                >
                  {lenke.label}
                </a>
              ) : (
                <a
                  key={lenke.href}
                  href={lenke.href}
                  className={
                    mork
                      ? "inline-flex min-h-[36px] items-center rounded-full border border-white/25 px-3 py-1 text-white hover:bg-white/10"
                      : "inline-flex min-h-[36px] items-center rounded-full border border-ink/20 px-3 py-1 text-ink hover:bg-paper-2"
                  }
                >
                  {lenke.label}
                </a>
              ),
            )}
          </span>
        </li>
      ))}
    </ul>
  );
  if (kompakt) {
    return (
      <details className="relative text-sm">
        <summary className="inline-flex min-h-[44px] cursor-pointer list-none items-center rounded-full border-2 border-ink bg-card px-4 py-1 font-display font-semibold text-ink">
          {valg.lukket}
        </summary>
        <div className="absolute right-0 z-20 mt-2 w-72 rounded-[18px] border-2 border-ink bg-card p-4 shadow-lg">{liste}</div>
      </details>
    );
  }
  return (
    <nav aria-label={valg.overskrift}>
      <h2 className={mork ? "font-display text-lg font-bold text-white" : "font-display text-lg font-bold text-ink"}>{valg.overskrift}</h2>
      <div className="mt-3">{liste}</div>
    </nav>
  );
}

type SesongLenke = { href: string; label: string; navn?: "vinter" | "paske" | "sommer" | "host"; antall?: number };

function kortFerieNavn(s: SesongLenke, locale: Locale): string {
  if (s.navn === "vinter") return locale === "sv" ? "Sportlov" : locale === "en" ? "Winter" : "Vinterferie";
  if (s.navn === "paske") return locale === "sv" ? "Påsk" : locale === "en" ? "Easter" : "Påske";
  if (s.navn === "sommer") return locale === "sv" ? "Sommar" : locale === "en" ? "Summer" : "Sommer";
  if (s.navn === "host") {
    if (locale !== "nb") return locale === "sv" ? "Höstlov" : "Autumn";
    // W-004: samme navn som på /hostferie/ («Høstferie … 2027»).
    // «Høstferie 2026/27» gjelder skoleåret; høstferien i det skoleåret er høsten 2026. Neste høstferie (2027) = sluttåret.
    const skolear = s.label.match(/(\d{4})\/(\d{2})/);
    if (skolear) return `Høstferie ${skolear[1].slice(0, 2)}${skolear[2]}`;
    const aar = s.label.match(/\d{4}/)?.[0];
    return aar ? `Høstferie ${aar}` : "Høstferie";
  }
  return s.label;
}

export function Header({
  tekst,
  locale,
  home,
  sesongLenker,
  aktivSesong,
  arrangorHref,
}: {
  tekst: Copy;
  locale: Locale;
  home: string;
  sesongLenker: SesongLenke[];
  aktivSesong?: string | null;
  arrangorHref: string;
}) {
  const [menyApen, setMenyApen] = useState(false);
  const forArrangorer = locale === "sv" ? "För arrangörer" : locale === "en" ? "For organisers" : "For arrangører";
  const kommerTekst = locale === "sv" ? "kommer" : locale === "en" ? "soon" : "kommer";

  return (
    <header className="bg-paper">
      <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <a href={home} className="inline-flex min-h-[44px] items-center gap-2.5 text-ink no-underline">
          <LogoMark size={38} />
          <span className="font-display text-[26px] font-bold leading-none tracking-tight text-ink">WeekSlot</span>
        </a>

        <nav aria-label={tekst.seasonsTitle} className="hidden items-center gap-6 md:flex">
          {sesongLenker.map((s) => {
            const aktiv = Boolean(aktivSesong && s.navn === aktivSesong);
            const tom = s.navn === "host" && s.antall === 0 && locale !== "nb";
            return (
              <a
                key={s.href}
                href={s.href}
                aria-current={aktiv ? "page" : undefined}
                className={`inline-flex min-h-[44px] items-center gap-1.5 font-display text-[16px] font-semibold text-ink hover:underline ${aktiv ? "underline decoration-[3px] underline-offset-4" : ""}`}
              >
                <span>{kortFerieNavn(s, locale)}</span>
                {tom ? (
                  <span className="rounded-full border border-ink/40 bg-paper-2 px-2 py-0.5 font-sans text-[11px] font-medium text-muted">
                    {kommerTekst}
                  </span>
                ) : null}
              </a>
            );
          })}
          <a href={arrangorHref} className="btn-outline text-[15px]">
            {forArrangorer}
          </a>
        </nav>

        <button
          type="button"
          aria-expanded={menyApen}
          aria-label={menyApen ? "Lukk meny" : "Åpne meny"}
          onClick={() => setMenyApen((v) => !v)}
          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full border-2 border-ink bg-card text-ink md:hidden"
        >
          {menyApen ? (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
            </svg>
          )}
        </button>
      </div>

      {menyApen ? (
        <nav aria-label={tekst.seasonsTitle} className="border-t-2 border-ink/15 bg-card px-4 py-4 md:hidden">
          <ul className="grid gap-2">
            {sesongLenker.map((s) => {
              const aktiv = Boolean(aktivSesong && s.navn === aktivSesong);
              const tom = s.navn === "host" && s.antall === 0 && locale !== "nb";
              return (
                <li key={s.href}>
                  <a
                    href={s.href}
                    aria-current={aktiv ? "page" : undefined}
                    onClick={() => setMenyApen(false)}
                    className={`flex min-h-[44px] items-center justify-between rounded-[14px] px-3 py-2 font-display text-lg font-semibold text-ink ${aktiv ? "bg-paper-2 underline decoration-2" : "hover:bg-paper"}`}
                  >
                    <span>{kortFerieNavn(s, locale)}</span>
                    {tom ? (
                      <span className="rounded-full bg-paper-2 px-2.5 py-0.5 font-sans text-xs font-medium text-muted">
                        {kommerTekst}
                      </span>
                    ) : null}
                  </a>
                </li>
              );
            })}
            <li className="pt-2">
              <a href={arrangorHref} className="btn-outline w-full text-center">
                {forArrangorer}
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

export function Footer({
  tekst,
  locale,
  tipHref,
  privacyHref,
  kommunerHref,
  arrangorHref,
  land,
  samtykkeTekst,
}: {
  tekst: Copy;
  locale: Locale;
  tipHref: string;
  privacyHref: string;
  kommunerHref: string;
  arrangorHref: string;
  land: LandValg;
  samtykkeTekst?: string;
}) {
  const kommunerLabel = locale === "sv" ? "Alla kommuner" : locale === "en" ? "All municipalities" : "Alle kommuner";
  const forArrangorer = locale === "sv" ? "För arrangörer" : locale === "en" ? "For organisers" : "For arrangører";
  return (
    <footer className="mt-20 bg-ink text-white">
      <div className="mx-auto max-w-[1120px] px-4 py-10 text-sm sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <LogoMark size={32} />
          <span className="font-display text-2xl font-bold text-white">WeekSlot</span>
        </div>

        <div className="mt-6">
          <Landvelger valg={land} mork />
        </div>

        <p className="mt-6 max-w-2xl text-white/80">{tekst.trust}</p>

        <nav aria-label="Bunnlenker" className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          <a className="inline-flex min-h-[44px] items-center text-white underline-offset-4 hover:underline" href={kommunerHref}>
            {kommunerLabel}
          </a>
          <a className="inline-flex min-h-[44px] items-center text-white underline-offset-4 hover:underline" href={arrangorHref}>
            {forArrangorer}
          </a>
          <a className="inline-flex min-h-[44px] items-center text-white underline-offset-4 hover:underline" href={privacyHref}>
            {tekst.privacyLink}
          </a>
          {samtykkeTekst ? (
            <a id="samtykkeinnstillinger" className="inline-flex min-h-[44px] items-center text-white underline-offset-4 hover:underline" href="#samtykkeinnstillinger">
              {samtykkeTekst}
            </a>
          ) : null}
          <a className="inline-flex min-h-[44px] items-center text-white underline-offset-4 hover:underline" href={tipHref}>
            {tekst.tipCta}
          </a>
        </nav>

        <p className="mt-6 border-t border-white/15 pt-5 text-xs text-white/75">
          {utgiverTekst(locale)} · <a className="text-white underline hover:no-underline" href="mailto:kontakt@weekslot.com">kontakt@weekslot.com</a>
        </p>
      </div>
    </footer>
  );
}
