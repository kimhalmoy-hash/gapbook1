"use client";

import { useState } from "react";
import { AgeIcon, CalendarIcon, PinIcon } from "@/components/Icons";
import { rensTrinnITittel, statusMerke, typeFarge } from "@/lib/design";
import { filterTyper, typeNavnFilter } from "@/lib/typer.mjs";
import type { Copy, Locale } from "@/lib/i18n";
import type { CampView } from "@/lib/katalog";
import { prisVisning } from "@/lib/pure.mjs";

export function CampDetail({
  camp,
  crumbs,
  tekst,
  locale,
}: {
  camp: CampView;
  crumbs: { name: string; href: string }[];
  tekst: Copy;
  locale: Locale;
}) {
  const [aktivIndeks, setAktivIndeks] = useState(0);
  const farge = typeFarge(camp.typeSlug);
  const typeNavn = filterTyper(camp).map((t) => typeNavnFilter(t, locale)).join(" · ");
  const status = statusMerke(camp, locale);
  const { tittel, trinnMerknad } = rensTrinnITittel(camp.tittel, camp.alderLabel);

  const ukerader = camp.ukerader.length ? camp.ukerader : null;
  const valgtRad = ukerader ? ukerader[aktivIndeks] || ukerader[0] : null;

  const aktivUkeLabel = valgtRad ? valgtRad.ukeLabel : camp.ukeLabel;
  const aktivDatoLabel = valgtRad ? valgtRad.datoLabel : camp.datoLabel;
  const aktivPris = prisVisning(
    valgtRad ? valgtRad.prisLabel : camp.prisLabel,
    valgtRad ? valgtRad.prisNotat : camp.prisNotat,
    tekst.priceMissing,
  );
  const aktivUrl = valgtRad ? valgtRad.url : camp.url;
  const aktivSjekket = valgtRad ? valgtRad.sjekketLabel : camp.sjekketLabel;

  const erForventet = status.kode === "forventet";
  const ctaTekst = camp.utenPamelding ? tekst.seeOrganiser : tekst.signup;
  const betalingLinje =
    locale === "sv"
      ? "Anmälan och betalning sker hos arrangören."
      : locale === "en"
        ? "Registration and payment happen with the organiser."
        : "Påmelding og betaling skjer hos arrangøren.";
  const narLabel = locale === "sv" ? "När" : locale === "en" ? "When" : "Når";
  const alderLabel = locale === "sv" ? "Ålder" : locale === "en" ? "Age" : "Alder";
  const stedLabel = locale === "sv" ? "Plats" : locale === "en" ? "Location" : "Sted";
  const sammeLeirTittel =
    locale === "sv" ? "Samma läger, andra veckor" : locale === "en" ? "Same camp, other weeks" : "Samme leir, andre uker";

  const kildeErAnnenUrl = Boolean(camp.tilbyderUrl && camp.tilbyderUrl !== aktivUrl);
  const samletMerknad = [trinnMerknad ? `Passer for ${trinnMerknad}.` : null, camp.notat].filter(Boolean).join("\n\n");

  return (
    <>
      <div className="lg:grid lg:grid-cols-[1fr_340px] lg:items-start lg:gap-10">
        {/* Venstre kolonne */}
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            {crumbs.map((c, i) => (
              <span key={`${c.href}-${i}`}>
                {i > 0 ? <span className="mx-2">/</span> : null}
                {i === crumbs.length - 1 ? (
                  <span className="text-ink">{c.name}</span>
                ) : (
                  <a className="hover:text-ink hover:underline" href={c.href}>
                    {c.name}
                  </a>
                )}
              </span>
            ))}
          </nav>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-full border-2 border-ink px-3.5 py-1 font-display text-xs font-semibold text-ink"
              style={{ backgroundColor: farge }}
            >
              {typeNavn}
            </span>
          </div>

          <h1 className="mt-3 font-display text-[32px] font-bold leading-[1.1] text-ink sm:text-[44px]">{tittel}</h1>

          <p className="mt-2 text-base font-medium text-muted">
            {camp.tilbyder} · {camp.sted}
          </p>

          {/* Tre faktabokser: Når · Alder · Sted */}
          <dl className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-[20px] border-2 border-ink bg-card p-4">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <CalendarIcon className="h-4 w-4 text-ink" />
                {narLabel}
              </dt>
              <dd className="mt-1.5">
                {!aktivUkeLabel && camp.status === "forventet" ? (
                  aktivDatoLabel ? null : <span className="block font-display text-xl font-bold leading-tight text-ink">{(locale === "sv" ? "Datum inte angivet" : locale === "en" ? "Date not specified" : "Dato ikke oppgitt")}</span>
                ) : <span className="block font-display text-xl font-bold leading-tight text-ink">{aktivUkeLabel}</span>}
                {aktivDatoLabel ? <span className="mt-0.5 block text-sm text-muted">{aktivDatoLabel}</span> : null}
              </dd>
            </div>

            <div className="rounded-[20px] border-2 border-ink bg-card p-4">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <AgeIcon className="h-4 w-4 text-ink" />
                {alderLabel}
              </dt>
              <dd className="mt-1.5 font-display text-xl font-bold leading-tight text-ink">
                {camp.alderAvledet || camp.alderLabel || tekst.ageMissing}
              </dd>
            </div>

            <div className="rounded-[20px] border-2 border-ink bg-card p-4">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                <PinIcon className="h-4 w-4 text-ink" />
                {stedLabel}
              </dt>
              <dd className="mt-1.5 font-display text-xl font-bold leading-tight text-ink">{camp.sted}</dd>
            </div>
          </dl>

          {/* «Samme leir, andre uker»: ukene som runde knapper/lenker, denne uka markert i marine */}
          {ukerader && ukerader.length > 1 ? (
            <section className="mt-8">
              <h2 className="font-serif text-2xl">{sammeLeirTittel}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {ukerader.map((rad, i) => {
                  const valgt = i === aktivIndeks;
                  return (
                    <button
                      key={rad.id}
                      type="button"
                      aria-pressed={valgt}
                      onClick={() => setAktivIndeks(i)}
                      className={`inline-flex min-h-[44px] items-center rounded-full border-2 border-ink px-4 py-1.5 font-display text-sm font-semibold transition-colors ${
                        valgt ? "bg-ink text-white" : "bg-card text-ink hover:bg-paper-2"
                      }`}
                    >
                      {rad.ukeLabel || rad.datoLabel || (locale === "sv" ? "Vecka inte angiven" : locale === "en" ? "Week not specified" : "Uke ikke oppgitt")}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Lang merknad (flyttet hit fra kortet) */}
          {samletMerknad ? (
            <section className="mt-8 rounded-[20px] border-2 border-ink bg-paper-2 p-5">
              <h2 className="font-display text-lg font-bold text-ink">{tekst.note}</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink">{samletMerknad}</p>
            </section>
          ) : null}

          {/* Kilde og sjekkdato i én setning (viser ikke duplikatlenke når kilde === påmeldings-URL) */}
          <p className="mt-6 text-sm text-muted">
            {tekst.source}:{" "}
            {kildeErAnnenUrl && camp.tilbyderUrl ? (
              <a href={camp.tilbyderUrl} rel="noopener noreferrer" className="font-medium text-ink underline">
                {camp.tilbyder}
              </a>
            ) : (
              <span className="font-medium text-ink">{camp.tilbyder}</span>
            )}
            {aktivSjekket ? ` · ${aktivSjekket}` : ""}
          </p>
        </div>

        {/* Høyre kolonne: sticky prispanel med marine skygge */}
        <aside className="mt-8 lg:sticky lg:top-6 lg:mt-0">
          <div className="panel-marine p-6">
            <span
              className="inline-flex items-center rounded-full border-2 border-ink px-3.5 py-1 font-display text-xs font-semibold text-ink"
              style={{ backgroundColor: status.bg }}
            >
              {status.label}
            </span>

            <div className="mt-4">
              {erForventet ? (
                <p className="text-base font-semibold text-ink">{aktivPris.linje}</p>
              ) : (
                <p className="font-display text-[32px] font-bold leading-none text-ink">{aktivPris.linje}</p>
              )}
              {aktivPris.notat ? <p className="mt-1.5 text-sm text-muted">{aktivPris.notat}</p> : null}
              {valgtRad?.apnerLabel ? <p className="mt-1.5 text-sm font-medium text-ink">{valgtRad.apnerLabel}</p> : null}
            </div>

            <a
              href={aktivUrl}
              rel="noopener noreferrer"
              className="btn-primary mt-5 w-full text-center text-base"
            >
              {ctaTekst}
            </a>

            <p className="mt-3 text-center text-xs text-muted">{betalingLinje}</p>
          </div>
        </aside>
      </div>

      {/* Mobil: fast knapp nederst på skjermen */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink bg-paper/95 px-4 py-3 backdrop-blur sm:hidden">
        <a href={aktivUrl} rel="noopener noreferrer" className="btn-primary w-full text-center text-base">
          {ctaTekst}
        </a>
      </div>
    </>
  );
}
