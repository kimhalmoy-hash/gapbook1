import type { CSSProperties } from "react";
import { AgeIcon, CalendarIcon, PinIcon } from "@/components/Icons";
import { rensTrinnITittel, statusMerke, typeFarge } from "@/lib/design";
import { FILTER_TYPER, filterTyper, typeNavnFilter } from "@/lib/typer.mjs";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView } from "@/lib/katalog";
import { formaterUkeTall, prisVisning } from "@/lib/pure.mjs";
import { alderMerking, alderStatus, erForventetUke } from "@/lib/filter.mjs";

/**
 * W-035: oversetter den norske prisetiketten «2026-pris» (og «2025-pris» osv.) på kortene på /en/ og /sv/.
 * Resten av prisnotatet er arrangørens egen tekst og står som den er. Norsk (nb) returneres uendret.
 */
export function oversettPrisEtikett(tekst: string, locale: Locale | "de"): string {
  if (locale === "nb" || !tekst) return tekst;
  return tekst.replace(/(?<![\p{L}\p{N}])(20\d\d)-pris(?![\p{L}\p{N}])/gu, locale === "de" ? "Preis $1" : locale === "en" ? "$1 price" : "pris $1");
}

function localeFraCopy(tekst: Copy): Locale | "de" {
  if (tekst.htmlLang.startsWith("de")) return "de";
  if (tekst.htmlLang === "sv" || tekst.htmlLang.startsWith("sv")) return "sv";
  if (tekst.htmlLang === "en" || tekst.htmlLang.startsWith("en")) return "en";
  return "nb";
}

export function CampCard({ camp, tekst, alderFilter = "", ukeFilter = "" }: { camp: CampView; tekst: Copy; visNotat?: boolean; alderFilter?: string; ukeFilter?: string }) {
  const locale = localeFraCopy(tekst);
  const farge = typeFarge(camp.typeSlug);
  const status = statusMerke(camp, locale);
  const { tittel } = rensTrinnITittel(camp.tittel, camp.alderLabel);
  const prisRaatt = prisVisning(camp.prisLabel, camp.prisNotat, tekst.priceMissing);
  // W-035: prisetiketter og -notater fra norske kilder vises med oversatte ord på /en/ og /sv/.
  const pris = {
    linje: oversettPrisEtikett(prisRaatt.linje, locale),
    notat: prisRaatt.notat ? oversettPrisEtikett(prisRaatt.notat, locale) : prisRaatt.notat,
  };
  const seTilbudet = locale === "de" ? "Angebot ansehen" : locale === "sv" ? "Se erbjudandet" : locale === "en" ? "View camp" : "Se tilbudet";
  const alderTekst = camp.alderAvledet || camp.alderLabel || tekst.ageMissing;
  const visUkjentAlder = Boolean(alderFilter) && alderStatus(camp, alderFilter) === "ukjent";
  const erForventet = status.kode === "forventet";
  const forventetUker = camp.fjoraarsUker || [];
  const valgtForventet = Boolean(ukeFilter && erForventetUke(camp, ukeFilter));
  const forventetListe = valgtForventet ? [Number(ukeFilter)] : forventetUker;
  const ukeVisning = forventetListe.length
    ? (locale === "de"
        ? "Voraussichtliche Woche "
        : locale === "sv"
        ? "Förväntad vecka "
        : locale === "en"
          ? (forventetListe.length === 1 ? "Expected week " : "Expected weeks ")
          : "Forventet uke ") +
      formaterUkeTall(forventetListe) +
      (locale === "de" ? " (basierend auf " : locale === "sv" ? " (utifrån " : locale === "en" ? " (based on " : " (basert på ") +
      ((Number(camp.sesong.match(/(\d{4})$/)?.[1]) || 2027) - 1) +
      ")"
    : camp.ukeLabel;

  return (
    <article
      id={camp.id}
      className="ticket flex h-full min-w-0 flex-col p-5"
      style={{ "--card-shadow": farge } as CSSProperties}
    >
      {/* Sone 1: Topp — type-merkelapp til venstre, statusmerkelapp til høyre */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex flex-wrap gap-1.5">
          {filterTyper(camp).map((t) => (
            <span
              key={t}
              className="inline-flex items-center rounded-full border-2 border-ink px-3 py-0.5 font-display text-xs font-semibold text-ink"
              style={{ backgroundColor: FILTER_TYPER[t]?.farge || farge }}
            >
              {typeNavnFilter(t, locale)}
            </span>
          ))}
        </span>
        <span
          className="inline-flex items-center rounded-full border-2 border-ink px-3 py-0.5 font-display text-xs font-semibold text-ink"
          style={{ backgroundColor: status.bg }}
        >
          {status.label}
        </span>
      </div>

      {/* Sone 2: Tittel (Fredoka 23px desktop / 20px mobil) og arrangør (dempet) */}
      <h2 className="mt-3.5 font-display text-[20px] font-bold leading-snug text-ink sm:text-[23px]">
        <a href={camp.href} className="hover:underline">
          {tittel}
        </a>
      </h2>
      <p className="mt-1 text-sm text-muted">{camp.tilbyder}</p>

      {/* Sone 3: Tre faktalinjer med ikon på desktop; slått sammen til to linjer på mobil (<= 640px) */}
      <dl className="mt-4 grid gap-2 text-sm text-ink">
        {!ukeVisning && camp.status === "forventet" ? (
          camp.datoLabel ? (
            <div className="flex items-start gap-2">
              <dt className="sr-only">{locale === "de" || locale === "sv" ? "Datum" : locale === "en" ? "Date" : "Dato"}</dt>
              <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
              <dd><span className="text-muted">{camp.datoLabel}</span></dd>
            </div>
          ) : null
        ) : (
          <div className="flex items-start gap-2">
            <dt className="sr-only">{locale === "de" ? "Woche" : locale === "sv" ? "Vecka" : locale === "en" ? "Week" : "Uke"}</dt>
            <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
            <dd>
              <span className="font-medium" data-forventet-uke={forventetListe.length ? "1" : undefined}>{ukeVisning}</span>
              {camp.datoLabel ? <span className="text-muted"> · {camp.datoLabel}</span> : null}
            </dd>
          </div>
        )}

        {/* Mobil: sted og alder på én linje */}
        <div className="flex items-start gap-2 sm:hidden">
          <dt className="sr-only">{locale === "de" ? "Ort und Alter" : locale === "sv" ? "Plats och ålder" : locale === "en" ? "Place and age" : "Sted og alder"}</dt>
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
          <dd>
            {camp.sted} <span className="text-muted">· {alderTekst}</span>
          </dd>
        </div>

        {/* Desktop: sted og alder på hver sin linje */}
        <div className="hidden items-start gap-2 sm:flex">
          <dt className="sr-only">{locale === "de" ? "Ort" : locale === "sv" ? "Plats" : locale === "en" ? "Place" : "Sted"}</dt>
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
          <dd>{camp.sted}</dd>
        </div>
        <div className="hidden items-start gap-2 sm:flex">
          <dt className="sr-only">{locale === "de" ? "Alter" : locale === "sv" ? "Ålder" : locale === "en" ? "Age" : "Alder"}</dt>
          <AgeIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink" />
          <dd>{alderTekst}</dd>
        </div>
      </dl>

      {visUkjentAlder ? (
        <p className="mt-3 rounded-[12px] border-2 border-dashed border-ink bg-paper-2 px-3 py-2 text-sm font-semibold text-ink" data-alder-ukjent>
          {alderMerking(locale)}
        </p>
      ) : null}

      {/* Sone 4: Bunn over 2px stiplet linje — pris stor (eller liten for Forventet 2027) + marine knapp */}
      <div className="dashed-divider mt-auto flex flex-wrap items-end justify-between gap-3 pt-4 mt-5">
        <div className="min-w-0">
          {erForventet ? (
            <p className="text-sm font-semibold text-ink">{pris.linje}</p>
          ) : (
            <p className="font-display text-[26px] font-bold leading-none text-ink sm:text-[28px]">{pris.linje}</p>
          )}
          {pris.notat ? (
            <p className="mt-1 text-xs text-muted">{pris.notat}</p>
          ) : camp.sjekketLabel ? (
            <p className="mt-1 text-xs text-muted">{camp.sjekketLabel}</p>
          ) : null}
        </div>
        <a href={camp.href} className="btn-secondary shrink-0 text-sm">
          {seTilbudet}
        </a>
      </div>
    </article>
  );
}

const RAD_HOYDE = 6; // to rader på bred skjerm

export function CampGrid({
  leirer,
  tekst,
  visNotat,
  midtISlot,
}: {
  leirer: CampView[];
  tekst: Copy;
  visNotat?: boolean;
  /** Fullbredde-innhold (annonse) mellom rad to og tre. Aldri inne i rutenettet. */
  midtISlot?: React.ReactNode;
}) {
  if (!leirer.length) return null;
  const grid = (liste: CampView[]) => (
    <div className="camp-grid">
      {liste.map((camp) => (
        <CampCard key={camp.id} camp={camp} tekst={tekst} visNotat={visNotat} />
      ))}
    </div>
  );
  if (!midtISlot || leirer.length <= RAD_HOYDE) return grid(leirer);
  return (
    <>
      {grid(leirer.slice(0, RAD_HOYDE))}
      {midtISlot}
      {grid(leirer.slice(RAD_HOYDE))}
    </>
  );
}
