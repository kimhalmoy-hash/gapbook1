import { Fragment } from "react";
import { AnnonsePlass } from "@/components/AnnonsePlass";
import { CampGrid } from "@/components/CampCard";
import { CampDetail } from "@/components/CampDetail";
import { FremhevetSide } from "@/components/FremhevetSide";
import { HeroSearch } from "@/components/HeroSearch";
import { KommuneSok } from "@/components/KommuneSok";
import { ValgtFerieKommune } from "@/components/ValgtFerieKommune";
import { HolidayFilterView } from "@/components/HolidayFilterView";
import { Footer, Header, Landvelger, SetLang } from "@/components/Chrome";
import { LogoMark } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { SesongGuide } from "@/components/SesongGuide";
import { StarlinkVerve } from "@/components/StarlinkVerve";
import { ETIKETTER, adsenseAktiv, annonsePlasser } from "@/lib/annonser.mjs";
import { typeFarge, typeGruppeNokkel, typeVisningsNavn, utgiverTekst } from "@/lib/design";
import { COPY, fyll, type Copy, type Locale } from "@/lib/i18n";
import { I_DAG, indekserbar, jsonLd, mailto, modell, sammeSti, type CampView, type Rute } from "@/lib/katalog";
import { landvelger } from "@/lib/landvelger.mjs";
import { starlinkVerveAntall } from "@/lib/starlink-verve.mjs";
import { lesPersonvernMd, parsePersonvern, type Inline, type PersonvernBlokk } from "@/lib/personvern.mjs";


function landkortLocale(maal: string | null): Locale | "de" {
  const s = String(maal || "");
  if (s.startsWith("de")) return "de";
  if (s.startsWith("sv")) return "sv";
  return "en";
}

/** Tekst for filter og kort på landsidene. Bare visning; ingen nye språk i rutene. */
function landkortTekst(maal: string | null): Copy {
  const sprak = landkortLocale(maal);
  if (sprak === "sv") {
    return {
      ...COPY.sv,
      htmlLang: maal || "sv-SE",
      filters: { ...COPY.sv.filters, place: "Region eller ort" },
    };
  }
  if (sprak === "en") {
    return {
      ...COPY.en,
      htmlLang: maal || "en-GB",
      ageMissing: "Age not stated",
      priceMissing: "Price not stated",
      filters: { ...COPY.en.filters, place: "Region or town" },
    };
  }
  return {
    ...COPY.en,
    htmlLang: maal || "de-DE",
    ageMissing: "Alter nicht angegeben",
    priceMissing: "Preis nicht angegeben",
    empty: "Keine Angebote gefunden.",
    filters: {
      ...COPY.en.filters,
      place: "Region oder Ort",
      all: "Alle",
      count: "{n} Angebote",
    },
  };
}

export function PageView({ rute }: { rute: Rute }) {
  const side = modell(rute);
  const tekst = side.tekst;
  const land = landvelger(
    side.spraakKode || rute.locale,
    rute.kind === "global" && rute.landKode ? rute.landKode : "NO",
    rute.locale,
  );
  const plasser = annonsePlasser({
    kind: rute.kind,
    indekserbar: indekserbar(rute),
    antallKort: side.leirer.length,
    tom: side.leirer.length === 0 && side.ferieListe.length === 0,
    ukerader: rute.kind === "leir" ? side.leirer[0]?.ukerader.length || 0 : 0,
    innholdsseksjoner: side.flereTilbud.length,
  });

  if (side.utenlandsk && side.spraakKode) {
    const utgiverLocale = side.spraakKode.startsWith("de")
      ? "de"
      : side.spraakKode.startsWith("sv")
        ? "sv"
        : "en";
    return (
      <div lang={side.spraakKode}>
        <SetLang locale={side.spraakKode} />
        {jsonLd(rute, side).map((blokk, i) => (
          <JsonLd key={i} data={blokk} />
        ))}
        <header className="bg-paper">
          <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-4 sm:px-6">
            <a href={side.crumbs[0]?.href || "/"} className="inline-flex min-h-[44px] items-center gap-2.5 text-ink no-underline">
              <LogoMark size={38} />
              <span className="font-display text-[26px] font-bold leading-none text-ink">WeekSlot</span>
            </a>
            <Landvelger valg={land} kompakt />
          </div>
        </header>
        <main className="mx-auto min-w-0 max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            {side.crumbs.map((c, i) => (
              <span key={`${c.href}-${i}`}>
                {i > 0 ? <span className="mx-2">/</span> : null}
                {i === side.crumbs.length - 1 ? <span>{c.name}</span> : <a className="hover:underline" href={c.href}>{c.name}</a>}
              </span>
            ))}
          </nav>
          <h1 className="mt-4 max-w-4xl font-display text-[34px] font-bold leading-tight text-ink sm:text-[48px]">{side.h1}</h1>
          {side.ingress ? <p className="mt-4 max-w-2xl text-lg text-muted">{side.ingress}</p> : null}
          {side.kalender ? (
            <KalenderLand
              kalender={side.kalender}
              kildeEtikett={kildeEtikett(side.spraakKode)}
              delomradeOverskrift={delomradeOverskrift(side.spraakKode)}
            />
          ) : null}
          {side.utenlandsk.lenker.length ? (
            <ul className="mt-6 flex flex-wrap gap-2 text-sm">
              {side.utenlandsk.lenker.map((lenke) => (
                <li key={lenke.href}>
                  <a className="inline-flex min-h-[40px] items-center rounded-full border-2 border-ink bg-card px-4 py-1 font-display font-semibold text-ink hover:bg-paper-2" href={lenke.href}>
                    {lenke.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          {side.landkort && side.landkort.length ? (
            <section className="mt-10" data-landkort>
              <HolidayFilterView
                leirer={side.landkort}
                tekst={landkortTekst(side.spraakKode)}
                locale={landkortLocale(side.spraakKode)}
                iDag={I_DAG}
              />
            </section>
          ) : side.utenlandsk.tilbud.length ? (
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {side.utenlandsk.tilbud.map((tilbud) => (
                <li key={tilbud.href + tilbud.tittel} className="rounded-[20px] border-2 border-ink bg-card px-5 py-4">
                  <a className="font-display text-lg font-bold text-ink hover:underline" href={tilbud.href} rel="noopener noreferrer">
                    {tilbud.tittel}
                  </a>
                  <p className="mt-1 text-sm text-muted">
                    {tilbud.tilbyder}
                    {tilbud.meta ? ` · ${tilbud.meta}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
        </main>
        <footer className="mt-20 bg-ink text-white">
          <div className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
            <Landvelger valg={land} mork />
            {adsenseAktiv() ? (
              <p className="mt-6 text-sm">
                <a id="samtykkeinnstillinger" className="text-white underline hover:no-underline" href="#samtykkeinnstillinger">{ETIKETTER[side.spraakKode?.startsWith("de") ? "de" : side.spraakKode?.startsWith("sv") ? "sv" : "en"].samtykke}</a>
              </p>
            ) : null}
            <p className="mt-6 border-t border-white/15 pt-5 text-xs text-white/75">
              {utgiverTekst(utgiverLocale)} · <a className="text-white underline hover:no-underline" href="mailto:kontakt@weekslot.com">kontakt@weekslot.com</a>
            </p>
          </div>
        </footer>
      </div>
    );
  }

  const prefix = rute.locale === "nb" ? "" : `/${rute.locale}`;
  // Starlink-vervebokser: 0 på ikke-norske sider, 1 på korte og 2–3 på lange norske sider.
  const starlink = starlinkVerveAntall(rute, side);
  const aktivSesong =
    rute.kind === "sesong" || rute.kind === "ferieUke" || rute.kind === "ferieKommune" || rute.kind === "fylke"
      ? rute.navn
      : null;

  return (
    <div lang={tekst.htmlLang} className={rute.kind === "leir" ? "pb-20 sm:pb-0" : undefined}>
      <SetLang locale={tekst.htmlLang} />
      {jsonLd(rute, side).map((blokk, i) => (
        <JsonLd key={i} data={blokk} />
      ))}
      <Header
        tekst={tekst}
        locale={rute.locale}
        home={side.crumbs[0]?.href || "/"}
        sesongLenker={side.sesongLenker}
        aktivSesong={aktivSesong}
        arrangorHref={`${prefix}/arrangor/`}
      />
      <main className="mx-auto min-w-0 max-w-[1120px] px-4 py-8 sm:px-6 sm:py-10">
        {rute.kind === "hjem" ? (
          <Hjem side={side} plasser={plasser} starlink={starlink} />
        ) : rute.kind === "fremhevet" ? (
          <FremhevetSide tekst={tekst} starlink={starlink} />
        ) : rute.kind === "personvern" ? (
          <Personvern locale={rute.locale} starlink={starlink} />
        ) : rute.kind === "kommuner" ? (
          <KommunerSide side={side} starlink={starlink} />
        ) : (
          <Innhold side={side} plasser={plasser} starlink={starlink} />
        )}
      </main>
      <Footer
        tekst={tekst}
        locale={rute.locale}
        tipHref={mailto(tekst.tipSubject)}
        privacyHref={rute.locale === "sv" ? "/sv/integritet/" : rute.locale === "en" ? "/en/privacy/" : "/personvern/"}
        kommunerHref={`${prefix}/kommuner/`}
        arrangorHref={`${prefix}/arrangor/`}
        land={land}
        samtykkeTekst={adsenseAktiv() ? ETIKETTER[rute.locale].samtykke : undefined}
      />
    </div>
  );
}

function heroTittelMedKorall(tittel: string) {
  const m = tittel.match(/(uke for uke|vecka för vecka|week by week)/i);
  if (!m || m.index == null) return tittel;
  const foran = tittel.slice(0, m.index);
  const aksent = m[0];
  const etter = tittel.slice(m.index + aksent.length);
  return (
    <>
      {foran}
      <span className="text-coral">{aksent}</span>
      {etter}
    </>
  );
}

function Hjem({ side, plasser, starlink }: { side: ReturnType<typeof modell>; plasser: string[]; starlink: number }) {
  const tekst = side.tekst;
  const locale = side.rute.locale;
  const prefix = locale === "nb" ? "" : `/${locale}`;

  // Aktivitetstyper til «Hva liker barnet ditt?» — sammenslått i UI, peker på eksisterende URL-er
  const typeKnapper = (() => {
    const sett = new Map<string, { nokkel: string; label: string; href: string; farge: string }>();
    for (const c of side.leirer) {
      const nokkel = typeGruppeNokkel(c.typeSlug);
      if (sett.has(nokkel)) continue;
      const slug = c.typeSlug;
      const erOffentlig = slug === "fotballskole" || slug === "rideleir" || slug === "seilleir" || slug === "idrettsleir";
      const href =
        nokkel === "ridning"
          ? `${prefix}/rideleir/`
          : nokkel === "vannsport"
            ? `${prefix}/seilleir/`
            : `${prefix}/${erOffentlig ? slug : `type/${slug}`}/`;
      sett.set(nokkel, {
        nokkel,
        label: typeVisningsNavn(slug, c.typeLabel, locale),
        href,
        farge: typeFarge(slug),
      });
    }
    return [...sett.values()].sort((a, b) => a.label.localeCompare(b.label, tekst.htmlLang));
  })();

  const hvaLikerTittel =
    locale === "sv" ? "Vad gillar ditt barn?" : locale === "en" ? "What does your child enjoy?" : "Hva liker barnet ditt?";
  const stegFarger = ["#FFC93C", "#8ED6F7", "#7EDFA5"];

  return (
    <>
      {/* Hero med dekor (kun forside) */}
      <section className="hero-dekor pt-2 sm:pt-4">
        <div className="hero-form hero-form-gul" aria-hidden="true" />
        <div className="hero-form hero-form-bla" aria-hidden="true" />
        <div className="hero-form hero-form-gronn" aria-hidden="true" />
        <div className="hero-form hero-form-korall" aria-hidden="true" />

        <div className="relative z-10 max-w-3xl">
          <p className="inline-block -rotate-2 rounded-full bg-ink px-4 py-1.5 font-display text-sm font-semibold text-white">
            {tekst.tagline.replace(/\.$/, "")}
          </p>
          <h1 className="mt-4 font-display text-[34px] font-bold leading-[1.06] text-ink sm:text-[54px] lg:text-[62px]">
            {heroTittelMedKorall(tekst.heroTitle)}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted sm:text-lg">{tekst.heroSub}</p>
        </div>

        <HeroSearch
          leirer={side.leirer}
          tekst={tekst}
          locale={locale}
          sesonger={side.sesongLenker}
          skoleaarKommuner={side.skoleaarKommuner}
          etterSok={<StarlinkVerve antall={starlink} plass="topp" />}
          iDag={I_DAG}
        />
      </section>

      {/* «Hva liker barnet ditt?»: fargede runde knapper */}
      <section className="mt-[52px]">
        <h2 className="font-display text-[24px] font-bold text-ink sm:text-[30px]">{hvaLikerTittel}</h2>
        <ul className="mt-5 flex flex-wrap gap-2.5">
          {typeKnapper.map((t) => (
            <li key={t.nokkel}>
              <a
                href={t.href}
                className="inline-flex min-h-[44px] items-center rounded-full border-2 border-ink px-4 py-2 font-display text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5 sm:text-base"
                style={{ backgroundColor: t.farge }}
              >
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <AnnonsePlass navn="H-1" plasser={plasser} tekst={tekst} />

      {/* «Slik funker det»: tre steg med tall i fargede sirkler (gul, blå, grønn) */}
      <section className="mt-[52px]">
        <h2 className="font-display text-[24px] font-bold text-ink sm:text-[30px]">{tekst.howTitle}</h2>
        <ol className="mt-5 grid gap-5 sm:grid-cols-3">
          {tekst.steps.map((steg, i) => (
            <li key={steg.t} className="rounded-[22px] border-[2.5px] border-ink bg-card p-6">
              <span
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink font-display text-xl font-bold text-ink"
                style={{ backgroundColor: stegFarger[i % stegFarger.length] }}
              >
                {i + 1}
              </span>
              <p className="mt-4 font-display text-xl font-bold text-ink">{steg.t}</p>
              <p className="mt-2 text-sm text-muted">{steg.d}</p>
            </li>
          ))}
        </ol>
      </section>

      <AnnonsePlass navn="R-2" plasser={plasser} tekst={tekst} />

      {/* Arrangørbånd i marine med hvit tekst og gul knapp */}
      <Arrangor tekst={tekst} />
      <StarlinkVerve antall={starlink} plass="midt" />
      <Tips tekst={tekst} />
      <StarlinkVerve antall={starlink} plass="bunn" />
    </>
  );
}

function KommunerSide({ side, starlink }: { side: ReturnType<typeof modell>; starlink: number }) {

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        {side.crumbs.map((c, i) => (
          <span key={`${c.href}-${i}`}>
            {i > 0 ? <span className="mx-2">/</span> : null}
            {i === side.crumbs.length - 1 ? <span className="text-ink">{c.name}</span> : <a className="hover:underline" href={c.href}>{c.name}</a>}
          </span>
        ))}
      </nav>
      <h1 className="mt-4 font-display text-[34px] font-bold leading-tight text-ink sm:text-[48px]">{side.h1}</h1>
      <p className="mt-3 max-w-2xl text-base text-muted sm:text-lg">{side.ingress}</p>

      <KommuneSok
        locale={side.rute.locale}
        totalt={side.skoleaarKommuner.length}
        medTilbud={side.skoleaarKommuner.filter((k) => k.antallTilbud > 0).length}
      />

      <StarlinkVerve antall={starlink} plass="topp" />

      {starlink >= 3 && side.skoleaarKommuner.length > 12 ? (
        <>
          <KommuneListe side={side} kommuner={side.skoleaarKommuner.slice(0, Math.ceil(side.skoleaarKommuner.length / 2))} />
          <StarlinkVerve antall={starlink} plass="midt" />
          <KommuneListe side={side} kommuner={side.skoleaarKommuner.slice(Math.ceil(side.skoleaarKommuner.length / 2))} />
        </>
      ) : (
        <KommuneListe side={side} kommuner={side.skoleaarKommuner} />
      )}
      <StarlinkVerve antall={starlink} plass="bunn" />
    </>
  );
}

function KommuneListe({
  side,
  kommuner,
}: {
  side: ReturnType<typeof modell>;
  kommuner: ReturnType<typeof modell>["skoleaarKommuner"];
}) {
  const locale = side.rute.locale;
  const ukeOrd = locale === "sv" ? "v." : locale === "en" ? "w." : "uke";
  const tilbudOrd = locale === "sv" ? "erbjudanden" : locale === "en" ? "camps" : "tilbud";
  return (
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kommuner.map((k) => {
          const uker = [
            k.vinter ? `Vinter: ${ukeOrd} ${k.vinter}` : null,
            k.sommer
              ? (k.sommerFra
                  ? (locale === "sv" ? "Sommar: från v. " : locale === "en" ? "Summer: from w. " : "Sommer: fra uke ")
                  : "Sommer: " + ukeOrd + " ") + k.sommer
              : null,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li key={k.slug} data-kommune-navn={k.navn} data-kommune-tilbud={k.antallTilbud}>
              <a
                href={k.href}
                className="flex min-h-[72px] flex-col justify-between rounded-[18px] border-2 border-ink bg-card px-4 py-3 text-ink no-underline hover:bg-paper-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-lg font-bold">{k.navn}</span>
                  {k.antallTilbud > 0 ? (
                    <span className="rounded-full bg-paper-2 px-2.5 py-0.5 text-xs font-semibold text-ink">
                      {k.antallTilbud} {tilbudOrd}
                    </span>
                  ) : null}
                </div>
                {uker ? <span className="mt-1 text-xs text-muted">{uker}</span> : null}
              </a>
            </li>
          );
        })}
      </ul>
  );
}

function InlineVisning({ inline }: { inline: Inline[] }) {
  return (
    <>
      {inline.map((del, i) => {
        if (del.type === "br") return <br key={i} />;
        if (del.type === "strong") return <strong key={i}>{del.text}</strong>;
        if (del.type === "a") {
          const ekstern = /^https?:/.test(del.href);
          return (
            <a key={i} className="font-medium text-ink underline hover:no-underline" href={del.href} {...(ekstern ? { rel: "noopener noreferrer" } : {})}>
              {del.text}
            </a>
          );
        }
        return <span key={i}>{del.text}</span>;
      })}
    </>
  );
}

function PersonvernBlokkVisning({ blokk }: { blokk: PersonvernBlokk }) {
  if (blokk.type === "h1")
    return (
      <h1 className="max-w-4xl font-display text-[34px] font-bold leading-tight text-ink sm:text-[48px]">
        <InlineVisning inline={blokk.inline} />
      </h1>
    );
  if (blokk.type === "h2")
    return (
      <h2 className="mt-10 font-display text-2xl font-bold text-ink sm:text-3xl">
        <InlineVisning inline={blokk.inline} />
      </h2>
    );
  if (blokk.type === "h3")
    return (
      <h3 className="mt-6 font-display text-xl font-bold text-ink">
        <InlineVisning inline={blokk.inline} />
      </h3>
    );
  if (blokk.type === "ul")
    return (
      <ul className="mt-3 grid list-disc gap-2 pl-6">
        {blokk.items.map((item, i) => (
          <li key={i}>
            <InlineVisning inline={item} />
          </li>
        ))}
      </ul>
    );
  return (
    <p className="mt-3">
      <InlineVisning inline={blokk.inline} />
    </p>
  );
}

function Personvern({ locale, starlink = 0 }: { locale: Locale; starlink?: number }) {
  const blokker = parsePersonvern(lesPersonvernMd(locale));
  // Boksene legges mellom avsnitt: etter innledningen, omtrent midtveis og etter siste avsnitt.
  const forsteH2 = blokker.findIndex((b) => b.type === "h2");
  const etterIntro = forsteH2 > 0 ? forsteH2 : Math.min(2, blokker.length);
  const midt = etterIntro + Math.ceil((blokker.length - etterIntro) / 2);
  return (
    <div className="max-w-2xl text-base sm:text-lg">
      {blokker.map((blokk, i) => (
        <div key={i}>
          {i === etterIntro ? <StarlinkVerve antall={starlink} plass="topp" /> : null}
          {i === midt && midt !== etterIntro ? <StarlinkVerve antall={starlink} plass="midt" /> : null}
          <PersonvernBlokkVisning blokk={blokk} />
        </div>
      ))}
      {etterIntro >= blokker.length ? <StarlinkVerve antall={starlink} plass="topp" /> : null}
      <StarlinkVerve antall={starlink} plass="bunn" />
    </div>
  );
}

function SommerKilder({ kilder }: { kilder: { href: string; label: string }[] }) {
  if (!kilder.length) return null;
  return (
    <>
      {kilder.map((kilde) => (
        <a key={kilde.href + kilde.label} className="ml-2 font-medium text-ink underline" href={kilde.href} rel="noopener noreferrer">
          {kilde.label}
        </a>
      ))}
    </>
  );
}

/** Sammenfoldet kommuneliste («Kommuner med fri …») som står under kortene på ferie- og ukesider. */
function FerieListeSeksjon({
  side,
  sammenfoldet,
}: {
  side: ReturnType<typeof modell>;
  sammenfoldet: boolean;
}) {
  const tekst = side.tekst;
  const locale = side.rute.locale;
  if (!side.ferieListe.length && !side.ferieListeMerknad) return null;
  const liste = (
    <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
      {side.ferieListe.map((f) => (
        <li key={`${f.href || f.kommune}-${f.label}`} className="rounded-[16px] border-2 border-ink bg-card px-4 py-3 text-sm">
          {f.href ? (
            <a className="font-display font-bold text-ink hover:underline" href={f.href}>{f.kommune}</a>
          ) : (
            <span className="font-display font-bold text-ink">{f.kommune}</span>
          )}
          <span className="text-muted">
            {" "}· {f.label}: {f.dato}
            {f.uker ? ` (${fyll(tekst.week, { nr: f.uker })})` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
  const merknad = side.ferieListeMerknad ? <p className="mt-4 max-w-3xl text-sm text-muted">{side.ferieListeMerknad}</p> : null;
  if (!sammenfoldet) {
    return (
      <section className="mt-8">
        {side.ferieOverskrift ? <h2 className="font-display text-2xl font-bold text-ink">{side.ferieOverskrift}</h2> : null}
        {side.ferieListe.length ? liste : null}
        {merknad}
      </section>
    );
  }
  const visTekst =
    locale === "sv"
      ? "Visa skolkalendern för alla kommuner (" + side.ferieListe.length + ")"
      : locale === "en"
        ? "Show the school calendar for all municipalities (" + side.ferieListe.length + ")"
        : "Vis skoleruta for alle kommuner (" + side.ferieListe.length + ")";
  return (
    <details className="group mt-10 rounded-[22px] border-2 border-ink bg-card px-5 py-4" data-skolerute-liste>
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-3 font-display text-lg font-bold text-ink [&::-webkit-details-marker]:hidden">
        <span>{visTekst}</span>
        <span aria-hidden="true" className="text-2xl leading-none transition-transform group-open:rotate-45">+</span>
      </summary>
      {side.ferieOverskrift ? <h2 className="mt-4 font-display text-xl font-bold text-ink">{side.ferieOverskrift}</h2> : null}
      {liste}
      {merknad}
    </details>
  );
}

const MAANED_LANG: Record<string, Record<string, string>> = {
  nb: { "jan.": "januar", "feb.": "februar", "mars": "mars", "apr.": "april", "mai": "mai", "juni": "juni", "juli": "juli", "aug.": "august", "sep.": "september", "okt.": "oktober", "nov.": "november", "des.": "desember" },
};

/** «22. feb. 2027–26. feb. 2027» → «22.–26. februar»; «24. feb. 2027–2. mars 2027» → «24. februar–2. mars». Andre språk: bare fjern årstall. */
function kortFerieDato(dato: string, locale: string): string {
  const deler = dato.split("–").map((d) => d.trim());
  const parse = (d: string) => {
    const m = d.match(/^(\d+)\.?\s*([^\s\d]+)\s*(\d{4})?$/);
    return m ? { dag: m[1], mnd: m[2] } : null;
  };
  if (locale !== "nb") return dato.replace(/\s\d{4}/g, "");
  const a = parse(deler[0]);
  const b = deler[1] ? parse(deler[1]) : null;
  if (!a) return dato.replace(/\s\d{4}/g, "");
  const lang = (m: string) => MAANED_LANG.nb[m] || m;
  if (!b) return `${a.dag}. ${lang(a.mnd)}`;
  if (a.mnd === b.mnd) return `${a.dag}.–${b.dag}. ${lang(a.mnd)}`;
  return `${a.dag}. ${lang(a.mnd)}–${b.dag}. ${lang(b.mnd)}`;
}

/** Én linje per kommune med ferieuka, f.eks. «Trondheim har vinterferie i uke 8 (22.–26. februar)». Vises når kommunen er valgt i filteret. */
function kommuneFerieLinjer(side: ReturnType<typeof modell>): Record<string, string> | undefined {
  const rute = side.rute;
  if (rute.kind !== "sesong" && rute.kind !== "ferieUke") return undefined;
  if (rute.navn === "sommer" || rute.navn === "host") return undefined;
  const locale = rute.locale;
  const ferie =
    rute.navn === "vinter"
      ? locale === "sv" ? "sportlov" : locale === "en" ? "its winter break" : "vinterferie"
      : locale === "sv" ? "påsklov" : locale === "en" ? "its Easter break" : "påskeferie";
  const ut: Record<string, string> = {};
  for (const f of side.ferieListe) {
    if (!f.slug) continue;
    const dato = kortFerieDato(f.dato, locale);
    const ukeOrd = locale === "sv" ? "vecka" : locale === "en" ? "week" : "uke";
    if (locale === "en") {
      ut[f.slug] = f.kommune + " has " + ferie + (f.uker ? " in " + ukeOrd + " " + f.uker : "") + (dato ? " (" + dato + ")" : "");
    } else {
      ut[f.slug] = f.kommune + " har " + ferie + (f.uker ? " i " + ukeOrd + " " + f.uker : "") + (dato ? " (" + dato + ")" : "");
    }
  }
  return ut;
}

function Innhold({ side, plasser, starlink }: { side: ReturnType<typeof modell>; plasser: string[]; starlink: number }) {
  const tekst = side.tekst;
  const erDetalj = side.rute.kind === "leir";
  const brukFilterPanel =
    !erDetalj &&
    (side.rute.kind === "sesong" ||
      side.rute.kind === "ferieUke" ||
      side.rute.kind === "fylke" ||
      side.rute.kind === "type" ||
      side.rute.kind === "ferieKommune" ||
      side.rute.kind === "skoleruta") &&
    side.leirer.length >= 2;

  // W-001: på ferie- og ukesider med tilbud står filter og kort rett under intro, og kommunelisten flyttes under kortene (sammenfoldet).
  const flyttFerieListe =
    side.ferieListe.length > 0 &&
    side.leirer.length > 0 &&
    (side.rute.kind === "sesong" || side.rute.kind === "ferieUke");

  if (erDetalj && side.leirer[0]) {
    const camp = side.leirer[0];
    // Sorter «Flere tilbud» så samme type i samme uke kommer først, så samme kommune
    const sorterFlere = (liste: CampView[]) => {
      const ukeSett = new Set(camp.uker);
      const gruppe = typeGruppeNokkel(camp.typeSlug);
      return [...liste].sort((a, b) => {
        const aSammeType = typeGruppeNokkel(a.typeSlug) === gruppe ? 1 : 0;
        const bSammeType = typeGruppeNokkel(b.typeSlug) === gruppe ? 1 : 0;
        const aSammeUke = a.uker.some((u) => ukeSett.has(u)) ? 1 : 0;
        const bSammeUke = b.uker.some((u) => ukeSett.has(u)) ? 1 : 0;
        const aScore = (aSammeType && aSammeUke ? 4 : 0) + (aSammeType ? 2 : 0) + (aSammeUke ? 1 : 0);
        const bScore = (bSammeType && bSammeUke ? 4 : 0) + (bSammeType ? 2 : 0) + (bSammeUke ? 1 : 0);
        return bScore - aScore;
      });
    };

    return (
      <>
        <CampDetail camp={camp} crumbs={side.crumbs} tekst={tekst} locale={side.rute.locale} />
        <StarlinkVerve antall={starlink} plass="topp" />
        {side.flereTilbud[0] ? <FlereTilbud seksjon={{ ...side.flereTilbud[0], leirer: sorterFlere(side.flereTilbud[0].leirer) }} /> : null}
        <AnnonsePlass navn="R-1" plasser={plasser} tekst={tekst} />
        {side.flereTilbud[1] ? <FlereTilbud seksjon={{ ...side.flereTilbud[1], leirer: sorterFlere(side.flereTilbud[1].leirer) }} /> : null}
        <AnnonsePlass navn="H-2" plasser={plasser} tekst={tekst} />
      </>
    );
  }

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        {side.crumbs.map((c, i) => (
          <span key={`${c.href}-${i}`}>
            {i > 0 ? <span className="mx-2">/</span> : null}
            {i === side.crumbs.length - 1 ? <span className="text-ink">{c.name}</span> : <a className="hover:underline" href={c.href}>{c.name}</a>}
          </span>
        ))}
      </nav>
      <h1 className="mt-4 max-w-4xl font-display text-[34px] font-bold leading-tight text-ink sm:text-[48px]">{side.h1}</h1>
      {side.rute.kind === "ferieKommune" && side.sommerLinje ? (
        <p className="mt-4 max-w-3xl text-base sm:text-lg">
          {side.sommerLinje}
          <SommerKilder kilder={side.sommerKilder} />
        </p>
      ) : null}
      {side.kalenderUke || side.skoleruteKort ? (
        <p className="mt-4 max-w-3xl text-base sm:text-lg">
          {side.kalenderUke
            ? side.kalenderUke
            : side.skoleruteKort?.ferier
                .map((f) => `${f.label}: ${f.dato}${f.uker ? ` (${fyll(tekst.week, { nr: f.uker })})` : ""}`)
                .join(" · ")}{" "}
          {side.skoleruteKort ? (
            <a className="font-medium text-ink underline" href={side.skoleruteKort.kildeUrl} rel="noopener noreferrer">
              {tekst.source}
            </a>
          ) : null}
        </p>
      ) : null}
      {side.rute.kind === "skoleruta" && side.rute.locale !== "nb" ? (
        <p className="mt-4 text-sm">
          <a className="font-medium text-ink underline" href={sammeSti(side.rute, "nb")}>{tekst.schoolCalendarNb}</a>
        </p>
      ) : null}
      {side.ingress ? <p className="mt-4 max-w-2xl text-base text-muted sm:text-lg">{side.ingress}</p> : null}
      {side.rute.kind === "sesong" && !brukFilterPanel && side.filterKommuner.length > 0 ? (
        <ValgtFerieKommune linjer={Object.fromEntries(side.filterKommuner.map((k) => {
          const f = side.ferieListe.find((x) => x.slug === k.slug);
          const locale = side.rute.locale;
          const host = side.rute.kind === "sesong" && side.rute.navn === "host";
          const ifEmpty = host
            ? (locale === "sv"
                ? k.navn + ": datumet är inte fastställt än."
                : locale === "en"
                  ? k.navn + ": the dates have not been set yet."
                  : k.navn + ": tidspunktet er ikke fastsatt ennå.")
            : (locale === "sv" ? "Vald kommun: " : locale === "en" ? "Selected municipality: " : "Valgt kommune: ") + k.navn;
          const line = f
            ? k.navn + " · " + f.label + ": " + f.dato + (f.uker ? " (" + fyll(tekst.week, { nr: f.uker }) + ")" : "")
            : ifEmpty;
          return [k.slug, line];
        }))} />
      ) : null}
      <StarlinkVerve antall={starlink} plass="topp" />
      {side.regionKalender ? <RegionKalender kalender={side.regionKalender} kilde={tekst.source} starlink={starlink} /> : null}
      {side.skoleruteKort ? (
        <section className="ticket mt-8 p-6">
          <h2 className="font-display text-2xl font-bold text-ink">{tekst.holidayHeading}</h2>
          <p className="mt-1 text-sm text-muted">{side.skoleruteKort.skolear}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {side.skoleruteKort.ferier.map((f) => (
              <li key={f.label} className="rounded-[14px] border border-line bg-paper p-3">
                <p className="font-display font-bold text-ink">{f.href ? <a className="hover:underline" href={f.href}>{f.label}</a> : f.label}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {f.dato}
                  {f.uker ? ` (${fyll(tekst.week, { nr: f.uker })})` : ""}
                </p>
              </li>
            ))}
          </ul>
          {side.sommerLinje ? (
            <p className="mt-4 text-sm">
              {side.sommerLinje}
              <SommerKilder kilder={side.sommerKilder} />
            </p>
          ) : null}
          {side.skoleruteKort.merknad ? (
            <>
              {/avvik avklart/i.test(side.skoleruteKort.merknad) ? (
                <p className="mt-4 text-sm">{tekst.datesResolved}</p>
              ) : /avvik/i.test(side.skoleruteKort.merknad) ? (
                <p className="mt-4 text-sm">{tekst.ownDates}</p>
              ) : null}
              <span dangerouslySetInnerHTML={{ __html: `<!-- ${side.skoleruteKort.merknad.replace(/--/g, "–")} -->` }} />
            </>
          ) : null}
          <p className="mt-3 text-sm">
            <a className="font-medium text-ink underline" href={side.skoleruteKort.kildeUrl} rel="noopener noreferrer">{tekst.source}</a>
          </p>
        </section>
      ) : null}
      {!flyttFerieListe && (side.ferieListe.length || side.ferieListeMerknad) ? (
        <FerieListeSeksjon side={side} sammenfoldet={false} />
      ) : null}

      <AnnonsePlass navn="H-1" plasser={plasser} tekst={tekst} />

      <section className="mt-10">
        {side.leirer.length ? (
          brukFilterPanel ? (
            <HolidayFilterView
              leirer={side.leirer}
              tekst={tekst}
              locale={side.rute.locale}
              midtISlot={<AnnonsePlass navn="H-3" plasser={plasser} tekst={tekst} />}
              kommuneFerie={kommuneFerieLinjer(side)}
              filterKommuner={side.filterKommuner}
              iDag={I_DAG}
            />
          ) : (
            <CampGrid
              leirer={side.leirer}
              tekst={tekst}
              midtISlot={<AnnonsePlass navn="H-3" plasser={plasser} tekst={tekst} />}
            />
          )
        ) : side.regionKalender ? null : (
          <div className="rounded-[22px] border-2 border-ink bg-paper-2 p-6">
            <p className="text-lg text-ink">
              {tekst.empty}{" "}
              <a className="font-display font-bold text-ink underline" href={mailto(tekst.tipSubject)}>{tekst.tipCta}</a>
            </p>
          </div>
        )}
      </section>

      {flyttFerieListe ? <FerieListeSeksjon side={side} sammenfoldet /> : null}

      <AnnonsePlass navn="R-2" plasser={plasser} tekst={tekst} />
      {side.rute.kind === "sesong" ? <SesongGuide rute={side.rute} /> : null}
      <Tips tekst={tekst} />
      {/* Regionskalenderen har sin egen midterste boks inne i kalenderen. */}
      {side.regionKalender ? null : <StarlinkVerve antall={starlink} plass="midt" />}
      <Arrangor tekst={tekst} />
      <StarlinkVerve antall={starlink} plass="bunn" />
    </>
  );
}

function kildeEtikett(spraakKode: string | null): string {
  if (spraakKode === "de-DE" || spraakKode === "de-AT") return "Quelle";
  if (spraakKode === "sv-SE") return "Källa";
  if (spraakKode === "en-GB" || spraakKode === "en-IE") return "Source";
  return "Kilde";
}

function delomradeOverskrift(spraakKode: string | null): string {
  if (spraakKode === "de-DE" || spraakKode === "de-AT") return "Gilt nur für Teile der Region";
  if (spraakKode === "sv-SE") return "Gäller endast delar av regionen";
  if (spraakKode === "en-GB" || spraakKode === "en-IE") return "Applies to parts of the region only";
  return "Gjelder bare deler av regionen";
}

function KalenderLand({
  kalender,
  kildeEtikett: kilde,
  delomradeOverskrift,
}: {
  kalender: NonNullable<ReturnType<typeof modell>["kalender"]>;
  kildeEtikett: string;
  delomradeOverskrift: string;
}) {
  return (
    <div className="mt-8 grid gap-8">
      {kalender.perioder.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {kalender.perioder.map((rad) => (
            <li key={`${rad.navn}-${rad.fra}`} className="rounded-[18px] border-2 border-ink bg-card px-4 py-3 text-sm">
              <p className="font-display text-base font-bold text-ink">{rad.navn}</p>
              <p className="mt-0.5 text-muted">{rad.fra}–{rad.til} · {rad.uke}</p>
              {rad.kilder.map((url, indeks) => (
                <a key={url} className="mr-3 mt-1 inline-block font-medium text-ink underline" href={url} rel="noopener noreferrer">
                  {rad.kilder.length > 1 ? `${kilde} ${indeks + 1}` : kilde}
                </a>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      {kalender.kommuner.map((kommune) => (
        <section key={kommune.navn}>
          <h2 className="font-display text-2xl font-bold text-ink">{kommune.navn}</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {kommune.rader.map((rad) => (
              <li key={`${kommune.navn}-${rad.navn}-${rad.fra}`}>{rad.navn}: {rad.fra}–{rad.til} · {rad.uke}</li>
            ))}
          </ul>
        </section>
      ))}
      {kalender.delomrade.length ? (
        <section>
          <h2 className="font-display text-2xl font-bold text-ink">{delomradeOverskrift}</h2>
          <ul className="mt-2 grid gap-1 text-sm">
            {kalender.delomrade.map((rad) => (
              <li key={`${rad.omrade}-${rad.navn}`}>{rad.omrade}: {rad.navn} {rad.fra}–{rad.til}</li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function RegionKalender({
  kalender,
  kilde,
  starlink = 0,
}: {
  kalender: NonNullable<ReturnType<typeof modell>["regionKalender"]>;
  kilde: string;
  starlink?: number;
}) {
  // Midterste boks på lange regionskalendere: etter omtrent halvparten av kommunene.
  const midtEtter = Math.ceil(kalender.kommuner.length / 2);
  return (
    <div className="mt-8 grid gap-8">
      <section>
        <h2 className="font-display text-2xl font-bold text-ink">Helligdager</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {kalender.helligdager.map((dag) => (
            <li key={dag.dato + dag.navn} className="rounded-[18px] border-2 border-ink bg-card px-4 py-3 text-sm">
              <p className="font-display font-bold text-ink">{dag.navn}</p>
              <p className="text-muted">
                {dag.dato} · {dag.uke}
                {dag.fridager === 1 ? " · 1 fridag" : dag.fridager > 1 ? ` · ${dag.fridager} fridager` : ""}
              </p>
              <Kilder urls={dag.kilder} kilde={kilde} />
            </li>
          ))}
        </ul>
      </section>
      {kalender.kommuner.map((kommune, i) => (
        <Fragment key={kommune.navn}>
        {i === midtEtter && i > 0 ? <StarlinkVerve antall={starlink} plass="midt" /> : null}
        <section>
          <h2 className="font-display text-2xl font-bold text-ink">
            {kommune.href ? <a className="hover:underline" href={kommune.href}>{kommune.navn}</a> : kommune.navn}
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {kommune.rader.map((rad) => (
              <li key={`${kommune.navn}-${rad.navn}-${rad.dato}`} className="rounded-[18px] border-2 border-ink bg-card px-4 py-3 text-sm">
                <p className="font-display font-bold text-ink">{rad.navn}</p>
                <p className="text-muted">
                  {rad.dato} · {rad.uke}
                  {rad.skolear ? ` · ${rad.skolear}` : ""}
                </p>
                <Kilder urls={rad.kilder} kilde={kilde} />
              </li>
            ))}
          </ul>
        </section>
        </Fragment>
      ))}
    </div>
  );
}

function Kilder({ urls, kilde }: { urls: string[]; kilde: string }) {
  if (!urls.length) return null;
  return (
    <p className="mt-1">
      {urls.map((url, indeks) => (
        <a key={url} className="mr-3 font-medium text-ink underline" href={url} rel="noopener noreferrer">
          {urls.length > 1 ? `${kilde} ${indeks + 1}` : kilde}
        </a>
      ))}
    </p>
  );
}

/** «Flere tilbud i kommunen»: lenker bare til andre, indekserbare tilbud. Kompakte avrundede rader uten påmeldingslenker. */
function FlereTilbud({ seksjon }: { seksjon: { rubrikk: string; leirer: CampView[] } }) {
  return (
    <section className="mt-12" data-flere-tilbud>
      <h2 className="font-serif text-2xl">{seksjon.rubrikk}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {seksjon.leirer.map((camp) => (
          <li key={camp.id} className="rounded-[18px] border-2 border-ink bg-card px-4 py-3.5 text-sm">
            <a className="font-display text-base font-bold text-ink hover:underline" href={camp.href}>
              {camp.tittel}
            </a>
            <span className="mt-1 block text-muted">
              {camp.tilbyder} · {camp.sted}{camp.ukeLabel ? " · " + camp.ukeLabel : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Arrangor({ tekst }: { tekst: Copy }) {
  return (
    <section className="mt-[52px] rounded-[24px] border-[2.5px] border-ink bg-ink p-7 text-white sm:p-9">
      <h2 className="font-display text-[26px] font-bold leading-tight text-white sm:text-[32px]">{tekst.providerTitle}</h2>
      <p className="mt-3 max-w-2xl text-base text-white/85">{tekst.providerBody}</p>
      <a href={mailto(tekst.providerSubject)} className="btn-primary mt-6 text-base">
        {tekst.providerCta}
      </a>
    </section>
  );
}

function Tips({ tekst }: { tekst: Copy }) {
  return (
    <section className="mt-[52px] rounded-[22px] border-2 border-ink bg-paper-2 p-6">
      <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">{tekst.tipTitle}</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">{tekst.tipBody}</p>
      <a href={mailto(tekst.tipSubject)} className="btn-outline mt-4 text-sm">
        {tekst.tipCta}
      </a>
    </section>
  );
}
