"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";

function normaliser(s: string): string {
  return s.toLocaleLowerCase("nb").replace(/ø/g, "o").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

/** Søker og filtrerer i den statiske kommunelisten. Alle lenkene ligger urørt i HTML-en. */
export function KommuneSok({ locale, totalt, medTilbud }: { locale: Locale; totalt: number; medTilbud: number }) {
  const [sok, setSok] = useState("");
  const [bareTilbud, setBareTilbud] = useState(false);
  const [antall, setAntall] = useState(totalt);
  const rot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const main = rot.current?.closest("main");
    if (!main) return;
    const q = normaliser(sok);
    let n = 0;
    for (const li of main.querySelectorAll<HTMLElement>("li[data-kommune-navn]")) {
      const navn = normaliser(li.dataset.kommuneNavn || "");
      const har = Number(li.dataset.kommuneTilbud || 0) > 0;
      const vis = (!q || navn.includes(q)) && (!bareTilbud || har);
      li.hidden = !vis;
      li.style.display = vis ? "" : "none";
      if (vis) n++;
    }
    setAntall(n);
  }, [sok, bareTilbud]);

  const tr = (nb: string, sv: string, en: string) => (locale === "sv" ? sv : locale === "en" ? en : nb);
  return (
    <div ref={rot} className="mt-6" role="search" aria-label={tr("Søk blant kommuner", "Sök bland kommuner", "Search municipalities")}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end sm:gap-6">
        <div className="grid gap-1.5">
          <label htmlFor="kommune-sok" className="font-display text-sm font-semibold text-ink">
            {tr("Søk etter kommune", "Sök efter kommun", "Search for a municipality")}
          </label>
          <input
            id="kommune-sok"
            type="search"
            className="input-playful"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            placeholder={tr("For eksempel Oslo", "Till exempel Oslo", "For example Oslo")}
            autoComplete="off"
          />
        </div>
        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-display text-sm font-semibold text-ink">
          <input
            type="checkbox"
            role="switch"
            aria-checked={bareTilbud}
            checked={bareTilbud}
            onChange={(e) => setBareTilbud(e.target.checked)}
            className="h-5 w-5 accent-ink"
          />
          {tr("Bare kommuner med tilbud", "Bara kommuner med erbjudanden", "Only municipalities with camps")} ({medTilbud})
        </label>
      </div>
      <p className="mt-2 text-sm text-muted" aria-live="polite">
        {antall === 0
          ? tr("Ingen kommuner passer søket.", "Inga kommuner matchar sökningen.", "No municipalities match your search.")
          : sok || bareTilbud
            ? tr("Viser " + antall + " av " + totalt + " kommuner", "Visar " + antall + " av " + totalt + " kommuner", "Showing " + antall + " of " + totalt + " municipalities")
            : tr(totalt + " kommuner", totalt + " kommuner", totalt + " municipalities")}
      </p>
      {antall === 0 ? (
        <button type="button" className="btn-outline mt-2 text-sm" onClick={() => { setSok(""); setBareTilbud(false); }}>
          {tr("Vis alle kommuner", "Visa alla kommuner", "Show all municipalities")}
        </button>
      ) : null}
    </div>
  );
}
