import { AnnonsePlass } from "@/components/AnnonsePlass";
import { CampGrid } from "@/components/CampCard";
import { FremhevetSide } from "@/components/FremhevetSide";
import { FilterBar } from "@/components/FilterBar";
import { Footer, Header, Landvelger } from "@/components/Chrome";
import { landvelger } from "@/lib/landvelger.mjs";
import { JsonLd } from "@/components/JsonLd";
import { SesongGuide } from "@/components/SesongGuide";
import { fyll, type Copy, type Locale } from "@/lib/i18n";
import { formaterUkeTall, prisVisning } from "@/lib/pure.mjs";
import { indekserbar, jsonLd, mailto, modell, sammeSti, site, type CampView, type Rute } from "@/lib/katalog";
import { ETIKETTER, adsenseAktiv, annonsePlasser } from "@/lib/annonser.mjs";
import { lesPersonvernMd, parsePersonvern, type Inline, type PersonvernBlokk } from "@/lib/personvern.mjs";
import { SetLang } from "@/components/Chrome";

export function PageView({ rute }: { rute: Rute }) {
  const side = modell(rute);
  const tekst = side.tekst;
  const land = landvelger(side.spraakKode || rute.locale, rute.kind === "global" && rute.landKode ? rute.landKode : "NO", rute.locale);
  const plasser = annonsePlasser({
    kind: rute.kind,
    indekserbar: indekserbar(rute),
    antallKort: side.leirer.length,
    tom: side.leirer.length === 0 && side.ferieListe.length === 0,
    ukerader: rute.kind === "leir" ? side.leirer[0]?.ukerader.length || 0 : 0,
    innholdsseksjoner: side.flereTilbud.length,
  });
  const spraak = (["nb", "sv", "en"] as Locale[]).map((locale) => ({
    locale,
    href: sammeSti(rute, locale),
    label: tekst.localeName[locale],
    current: locale === rute.locale,
  }));

  if (side.utenlandsk && side.spraakKode) {
    return (
      <div lang={side.spraakKode}>
        <SetLang locale={side.spraakKode} />
        {jsonLd(rute, side).map((blokk, i) => (
          <JsonLd key={i} data={blokk} />
        ))}
        <header className="border-b border-line bg-paper/90">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
            <a href={side.crumbs[0]?.href || "/"} className="font-serif text-2xl text-pine">WeekSlot</a>
            <Landvelger valg={land} kompakt />
          </div>
        </header>
        <main className="mx-auto min-w-0 max-w-6xl px-4 py-10">
          <nav aria-label="Breadcrumb" className="text-sm text-muted">
            {side.crumbs.map((c, i) => (
              <span key={`${c.href}-${i}`}>
                {i > 0 ? <span className="mx-2">/</span> : null}
                {i === side.crumbs.length - 1 ? <span>{c.name}</span> : <a className="hover:underline" href={c.href}>{c.name}</a>}
              </span>
            ))}
          </nav>
          <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-tight sm:text-5xl">{side.h1}</h1>
          {side.ingress ? <p className="mt-4 max-w-2xl text-lg text-muted">{side.ingress}</p> : null}
          {side.kalender ? <KalenderLand kalender={side.kalender} kildeEtikett={kildeEtikett(side.spraakKode)} delomradeOverskrift={delomradeOverskrift(side.spraakKode)} /> : null}
          {side.utenlandsk.lenker.length ? (
            <ul className="mt-6 flex flex-wrap gap-2 text-sm">
              {side.utenlandsk.lenker.map((lenke) => (
                <li key={lenke.href}><a className="text-pine hover:underline" href={lenke.href}>{lenke.label}</a></li>
              ))}
            </ul>
          ) : null}
          {side.utenlandsk.tilbud.length ? (
            <ul className="mt-8 grid gap-3">
              {side.utenlandsk.tilbud.map((tilbud) => (
                <li key={tilbud.href + tilbud.tittel} className="rounded-xl border border-line bg-card px-4 py-3">
                  <a className="font-medium text-pine hover:underline" href={tilbud.href} rel="noopener noreferrer">{tilbud.tittel}</a>
                  <p className="text-sm text-muted">{tilbud.tilbyder}{tilbud.meta ? ` · ${tilbud.meta}` : ""}</p>
                </li>
              ))}
            </ul>
          ) : null}
        </main>
        <footer className="mt-16 border-t border-line">
          <div className="mx-auto max-w-6xl px-4 py-8">
            <Landvelger valg={land} />
            {adsenseAktiv() ? (
              <p className="mt-6 text-sm">
                <a id="samtykkeinnstillinger" className="text-pine hover:underline" href="#samtykkeinnstillinger">{ETIKETTER[side.spraakKode?.startsWith("de") ? "de" : side.spraakKode?.startsWith("sv") ? "sv" : "en"].samtykke}</a>
              </p>
            ) : null}
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div lang={tekst.htmlLang}>
      <SetLang locale={tekst.htmlLang} />
      {jsonLd(rute, side).map((blokk, i) => (
        <JsonLd key={i} data={blokk} />
      ))}
      <Header
        tekst={tekst}
        home={side.crumbs[0]?.href || "/"}
        sesongLenker={side.sesongLenker}
        spraak={spraak}
        land={land}
      />
      <main className="mx-auto min-w-0 max-w-6xl px-4 py-10">
        {rute.kind === "hjem" ? <Hjem side={side} plasser={plasser} /> : rute.kind === "fremhevet" ? <FremhevetSide tekst={tekst} /> : rute.kind === "personvern" ? <Personvern locale={rute.locale} /> : <Innhold side={side} plasser={plasser} />}
      </main>
      <Footer tekst={tekst} tipHref={mailto(tekst.tipSubject)} privacyHref={rute.locale === "sv" ? "/sv/integritet/" : rute.locale === "en" ? "/en/privacy/" : "/personvern/"} land={land} samtykkeTekst={adsenseAktiv() ? ETIKETTER[rute.locale].samtykke : undefined} />
    </div>
  );
}

function Hjem({ side, plasser }: { side: ReturnType<typeof modell>; plasser: string[] }) {
  const tekst = side.tekst;
  const prefix = side.rute.locale === "nb" ? "" : `/${side.rute.locale}`;
  const kommuner = [...new Map(side.leirer.map((c) => [c.kommuneSlug, c.kommune])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1], tekst.htmlLang),
  );
  const typer = [...new Map(side.leirer.map((c) => [c.typeSlug, c.typeLabel])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1], tekst.htmlLang),
  );
  return (
    <>
      <p className="text-xs uppercase tracking-[0.22em] text-clay">{tekst.tagline}</p>
      <h1 className="mt-4 max-w-4xl font-serif text-5xl leading-[1.05] sm:text-6xl">{tekst.heroTitle}</h1>
      <p className="mt-5 max-w-2xl text-lg text-muted">{tekst.heroSub}</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#sok" className="rounded-full bg-clay px-6 py-3 text-white hover:bg-clay-dark">{tekst.ctaFind}</a>
        <a href={mailto(tekst.providerSubject)} className="rounded-full border border-pine px-6 py-3 text-pine hover:bg-pine hover:text-white">{tekst.ctaProviderNav}</a>
      </div>
      <section className="mt-12">
        <FilterBar leirer={side.leirer} tekst={tekst} sesonger={side.sesongLenker} />
      </section>
      <section className="mt-16">
        <h2 className="font-serif text-3xl">{tekst.howTitle}</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {tekst.steps.map((steg, i) => (
            <li key={steg.t} className="ticket p-5">
              <p className="text-sm text-clay">0{i + 1}</p>
              <p className="mt-2 font-serif text-2xl">{steg.t}</p>
              <p className="mt-2 text-sm text-muted">{steg.d}</p>
            </li>
          ))}
        </ol>
      </section>
      <AnnonsePlass navn="H-1" plasser={plasser} tekst={tekst} />
      <section className="mt-16">
        <h2 className="font-serif text-3xl">{tekst.explore}</h2>
        <h3 className="mt-6 font-serif text-2xl">{tekst.seasonsTitle}</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {side.sesongLenker.map((s) => (
            <a key={s.href} href={s.href} className="ticket p-5 hover:border-pine">
              <p className="font-serif text-2xl">{s.label}</p>
              <p className="mt-2 text-sm text-muted">{s.blurb}</p>
            </a>
          ))}
        </div>
        <h3 className="mt-8 font-serif text-2xl">{tekst.filters.place}</h3>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {kommuner.map(([slug, navn]) => (
            <li key={slug}>
              <a className="rounded-full border border-line bg-card px-3 py-1 hover:border-pine" href={`${prefix}/skoleruta/${slug}/`}>
                {navn}
              </a>
            </li>
          ))}
        </ul>
        <h3 className="mt-8 font-serif text-2xl">{tekst.filters.type}</h3>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm">
          {typer.map(([slug, navn]) => (
            <li key={slug}>
              <a className="rounded-full border border-line bg-card px-3 py-1 hover:border-pine" href={`${prefix}/${slug === "fotballskole" || slug === "rideleir" || slug === "seilleir" || slug === "idrettsleir" ? slug : `type/${slug}`}/`}>
                {navn}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <AnnonsePlass navn="R-2" plasser={plasser} tekst={tekst} />
      <Arrangor tekst={tekst} />
      <Tips tekst={tekst} />
    </>
  );
}

function SommerHub({ leirer, tekst }: { leirer: CampView[]; tekst: Copy }) {
  const bekreftet = leirer.filter((camp) => !camp.fjoraarsUker?.length);
  const grupper = new Map<string, { sort: number; heading: string; leirer: CampView[] }>();
  for (const camp of leirer) {
    if (!camp.fjoraarsUker?.length) continue;
    const uker = formaterUkeTall(camp.fjoraarsUker);
    const match = camp.sesong.match(/(\d{4})$/);
    const fjor = match ? Number(match[1]) - 1 : 2026;
    const key = `${fjor}:${uker}`;
    const heading = fyll(tekst.expectedSummerWeek, { fjor, uker });
    const eksisterende = grupper.get(key);
    if (eksisterende) eksisterende.leirer.push(camp);
    else grupper.set(key, { sort: camp.fjoraarsUker[0], heading, leirer: [camp] });
  }
  const sortert = [...grupper.values()].sort((a, b) => a.sort - b.sort || a.heading.localeCompare(b.heading, tekst.htmlLang));
  return (
    <>
      {bekreftet.length ? <CampGrid leirer={bekreftet} tekst={tekst} /> : null}
      {sortert.map((gruppe) => (
        <div key={gruppe.heading} className="mt-10">
          <h2 className="font-serif text-2xl">{gruppe.heading}</h2>
          <div className="mt-4">
            <CampGrid leirer={gruppe.leirer} tekst={tekst} />
          </div>
        </div>
      ))}
    </>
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
            <a key={i} className="text-pine underline hover:text-pine-mid" href={del.href} {...(ekstern ? { rel: "noopener noreferrer" } : {})}>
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
      <h1 className="max-w-4xl font-serif text-4xl leading-tight sm:text-5xl">
        <InlineVisning inline={blokk.inline} />
      </h1>
    );
  if (blokk.type === "h2")
    return (
      <h2 className="mt-10 font-serif text-2xl sm:text-3xl">
        <InlineVisning inline={blokk.inline} />
      </h2>
    );
  if (blokk.type === "h3")
    return (
      <h3 className="mt-6 font-serif text-xl">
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

function Personvern({ locale }: { locale: Locale }) {
  const blokker = parsePersonvern(lesPersonvernMd(locale));
  return (
    <div className="max-w-2xl text-lg">
      {blokker.map((blokk, i) => (
        <PersonvernBlokkVisning key={i} blokk={blokk} />
      ))}
    </div>
  );
}

function SommerKilder({ kilder }: { kilder: { href: string; label: string }[] }) {
  if (!kilder.length) return null;
  return (
    <>
      {kilder.map((kilde) => (
        <a key={kilde.href + kilde.label} className="ml-2 text-pine hover:underline" href={kilde.href} rel="noopener noreferrer">
          {kilde.label}
        </a>
      ))}
    </>
  );
}

function Innhold({ side, plasser }: { side: ReturnType<typeof modell>; plasser: string[] }) {
  const tekst = side.tekst;
  const erDetalj = side.rute.kind === "leir";
  return (
    <>
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        {side.crumbs.map((c, i) => (
          <span key={`${c.href}-${i}`}>
            {i > 0 ? <span className="mx-2">/</span> : null}
            {i === side.crumbs.length - 1 ? <span>{c.name}</span> : <a className="hover:underline" href={c.href}>{c.name}</a>}
          </span>
        ))}
      </nav>
      <h1 className="mt-4 max-w-4xl font-serif text-4xl leading-tight sm:text-5xl">{side.h1}</h1>
      {side.rute.kind === "ferieKommune" && side.sommerLinje ? (
        <p className="mt-4 max-w-3xl text-lg">
          {side.sommerLinje}
          <SommerKilder kilder={side.sommerKilder} />
        </p>
      ) : null}
      {side.kalenderUke || side.skoleruteKort ? (
        <p className="mt-4 max-w-3xl text-lg">
          {side.kalenderUke
            ? side.kalenderUke
            : side.skoleruteKort?.ferier
                .map((f) => `${f.label}: ${f.dato}${f.uker ? ` (${fyll(tekst.week, { nr: f.uker })})` : ""}`)
                .join(" · ")}{" "}
          {side.skoleruteKort ? (
            <a className="text-pine hover:underline" href={side.skoleruteKort.kildeUrl} rel="noopener noreferrer">
              {tekst.source}
            </a>
          ) : null}
        </p>
      ) : null}
      {side.rute.kind === "skoleruta" && side.rute.locale !== "nb" ? (
        <p className="mt-4 text-sm">
          <a className="text-pine hover:underline" href={sammeSti(side.rute, "nb")}>{tekst.schoolCalendarNb}</a>
        </p>
      ) : null}
      {side.ingress ? <p className="mt-4 max-w-2xl text-lg text-muted">{side.ingress}</p> : null}
      {side.regionKalender ? <RegionKalender kalender={side.regionKalender} kilde={tekst.source} /> : null}
      {side.skoleruteKort ? (
        <section className="ticket mt-8 p-5">
          <h2 className="font-serif text-2xl">{tekst.holidayHeading}</h2>
          <p className="mt-1 text-sm text-muted">{side.skoleruteKort.skolear}</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {side.skoleruteKort.ferier.map((f) => (
              <li key={f.label}>
                <p className="font-medium">{f.href ? <a className="hover:underline" href={f.href}>{f.label}</a> : f.label}</p>
                <p className="text-sm">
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
            <a className="text-pine hover:underline" href={side.skoleruteKort.kildeUrl} rel="noopener noreferrer">{tekst.source}</a>
          </p>
        </section>
      ) : null}
      {side.ferieListe.length ? (
        <section className="mt-8">
          <h2 className="font-serif text-2xl">{side.ferieOverskrift}</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {side.ferieListe.map((f) => (
              <li key={`${f.href || f.kommune}-${f.label}`} className="rounded-xl border border-line bg-card px-4 py-3 text-sm">
                {f.href ? (
                  <a className="font-medium text-pine hover:underline" href={f.href}>{f.kommune}</a>
                ) : (
                  <span className="font-medium">{f.kommune}</span>
                )}
                <span className="text-muted">
                  {" "}· {f.label}:                   {f.dato}
                  {f.uker ? ` (${fyll(tekst.week, { nr: f.uker })})` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <AnnonsePlass navn="H-1" plasser={plasser} tekst={tekst} />
      <section className="mt-10">
        {side.leirer.length ? (
          <>
            {side.rute.kind === "sesong" && side.rute.navn === "sommer" && !erDetalj ? (
              <SommerHub leirer={side.leirer} tekst={tekst} />
            ) : (
              <CampGrid
                leirer={side.leirer}
                tekst={tekst}
                visNotat={erDetalj}
                midtISlot={<AnnonsePlass navn="H-3" plasser={plasser} tekst={tekst} />}
              />
            )}
            {erDetalj && (side.leirer[0]?.ukerader.length || 0) > 1 ? (
              <div className="mt-8">
                <h2 className="font-serif text-2xl">{tekst.weeksHeading}</h2>
                <ul className="mt-4 grid gap-3">
                  {side.leirer[0].ukerader.map((uke) => (
                    <li key={uke.id} className="ticket min-w-0 p-4 text-sm">
                      <p className="font-medium">
                        {uke.ukeLabel}
                        {uke.datoLabel ? ` · ${uke.datoLabel}` : ""}
                      </p>
                      <p className="mt-1">
                        {(() => {
                          const pris = prisVisning(uke.prisLabel, uke.prisNotat, tekst.priceMissing);
                          return (
                            <>
                              {pris.linje}
                              {pris.notat ? <span className="mt-0.5 block text-muted">{pris.notat}</span> : null}
                            </>
                          );
                        })()}
                      </p>
                      <p className="mt-1">{uke.pameldingLabel}</p>
                      {uke.apnerLabel ? <p>{uke.apnerLabel}</p> : null}
                      {uke.sjekketLabel ? <p className="text-muted">{uke.sjekketLabel}</p> : null}
                      <a className="mt-2 inline-block text-pine hover:underline" href={uke.url} rel="noopener noreferrer">{tekst.sourceLink}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : side.regionKalender ? null : (
          <p className="text-lg">
            {tekst.empty}{" "}
            <a className="text-clay hover:underline" href={mailto(tekst.tipSubject)}>{tekst.tipCta}</a>
          </p>
        )}
      </section>
      {erDetalj ? (
        <>
          {side.flereTilbud[0] ? <FlereTilbud seksjon={side.flereTilbud[0]} /> : null}
          <AnnonsePlass navn="R-1" plasser={plasser} tekst={tekst} />
          {side.flereTilbud[1] ? <FlereTilbud seksjon={side.flereTilbud[1]} /> : null}
          <AnnonsePlass navn="H-2" plasser={plasser} tekst={tekst} />
        </>
      ) : (
        <AnnonsePlass navn="R-2" plasser={plasser} tekst={tekst} />
      )}
      {side.rute.kind === "sesong" ? <SesongGuide rute={side.rute} /> : null}
      {erDetalj ? null : (
        <>
          <Arrangor tekst={tekst} />
          <Tips tekst={tekst} />
        </>
      )}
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
        <ul className="grid gap-2">
          {kalender.perioder.map((rad) => (
            <li key={`${rad.navn}-${rad.fra}`} className="rounded-xl border border-line bg-card px-4 py-3 text-sm">
              <p className="font-medium">{rad.navn}</p>
              <p>{rad.fra}–{rad.til} · {rad.uke}</p>
              {rad.kilder.map((url, indeks) => (
                <a key={url} className="mr-3 text-pine hover:underline" href={url} rel="noopener noreferrer">
                  {rad.kilder.length > 1 ? `${kilde} ${indeks + 1}` : kilde}
                </a>
              ))}
            </li>
          ))}
        </ul>
      ) : null}
      {kalender.kommuner.map((kommune) => (
        <section key={kommune.navn}>
          <h2 className="font-serif text-2xl">{kommune.navn}</h2>
          <ul className="mt-2 text-sm">
            {kommune.rader.map((rad) => (
              <li key={`${kommune.navn}-${rad.navn}-${rad.fra}`}>{rad.navn}: {rad.fra}–{rad.til} · {rad.uke}</li>
            ))}
          </ul>
        </section>
      ))}
      {kalender.delomrade.length ? (
        <section>
          <h2 className="font-serif text-2xl">{delomradeOverskrift}</h2>
          <ul className="mt-2 text-sm">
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
}: {
  kalender: NonNullable<ReturnType<typeof modell>["regionKalender"]>;
  kilde: string;
}) {
  return (
    <div className="mt-8 grid gap-8">
      <section>
        <h2 className="font-serif text-2xl">Helligdager</h2>
        <ul className="mt-4 grid gap-2">
          {kalender.helligdager.map((dag) => (
            <li key={dag.dato + dag.navn} className="rounded-xl border border-line bg-card px-4 py-3 text-sm">
              <p className="font-medium">{dag.navn}</p>
              <p>
                {dag.dato} · {dag.uke}
                {dag.fridager === 1 ? " · 1 fridag" : dag.fridager > 1 ? ` · ${dag.fridager} fridager` : ""}
              </p>
              <Kilder urls={dag.kilder} kilde={kilde} />
            </li>
          ))}
        </ul>
      </section>
      {kalender.kommuner.map((kommune) => (
        <section key={kommune.navn}>
          <h2 className="font-serif text-2xl">
            {kommune.href ? <a className="hover:underline" href={kommune.href}>{kommune.navn}</a> : kommune.navn}
          </h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {kommune.rader.map((rad) => (
              <li key={`${kommune.navn}-${rad.navn}-${rad.dato}`} className="rounded-xl border border-line bg-card px-4 py-3 text-sm">
                <p className="font-medium">{rad.navn}</p>
                <p>
                  {rad.dato} · {rad.uke}
                  {rad.skolear ? ` · ${rad.skolear}` : ""}
                </p>
                <Kilder urls={rad.kilder} kilde={kilde} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Kilder({ urls, kilde }: { urls: string[]; kilde: string }) {
  if (!urls.length) return null;
  return (
    <p className="mt-1">
      {urls.map((url, indeks) => (
        <a key={url} className="mr-3 text-pine hover:underline" href={url} rel="noopener noreferrer">
          {urls.length > 1 ? `${kilde} ${indeks + 1}` : kilde}
        </a>
      ))}
    </p>
  );
}

/** «Flere tilbud i kommunen»: lenker bare til andre, indekserbare tilbud. Ikke leirkort, og ingen påmeldingslenker. */
function FlereTilbud({ seksjon }: { seksjon: { rubrikk: string; leirer: CampView[] } }) {
  return (
    <section className="mt-12" data-flere-tilbud>
      <h2 className="font-serif text-2xl">{seksjon.rubrikk}</h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {seksjon.leirer.map((camp) => (
          <li key={camp.id} className="rounded-xl border border-line bg-card px-4 py-3 text-sm">
            <a className="font-medium text-pine hover:underline" href={camp.href}>{camp.tittel}</a>
            <span className="mt-0.5 block text-muted">
              {camp.tilbyder} · {camp.sted} · {camp.ukeLabel}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Arrangor({ tekst }: { tekst: ReturnType<typeof modell>["tekst"] }) {
  return (
    <section id="arrangor" className="ticket mt-16 p-6 sm:p-8">
      <h2 className="font-serif text-3xl">{tekst.providerTitle}</h2>
      <p className="mt-3 max-w-2xl text-muted">{tekst.providerBody}</p>
      <p className="mt-2 text-sm">
        <a className="text-pine hover:underline" href={tekst.htmlLang === "nb" ? "/arrangor/" : `/${tekst.htmlLang}/arrangor/`}>{tekst.featuredLink}</a>
      </p>
      <a href={mailto(tekst.providerSubject)} className="mt-5 inline-block rounded-full bg-pine px-6 py-3 text-white hover:bg-pine-mid">
        {tekst.providerCta}
      </a>
      <p className="mt-3 text-sm text-muted">{tekst.emailLabel}: {site.kontaktEpost}</p>
    </section>
  );
}

function Tips({ tekst }: { tekst: ReturnType<typeof modell>["tekst"] }) {
  return (
    <section className="mt-10">
      <h2 className="font-serif text-3xl">{tekst.tipTitle}</h2>
      <p className="mt-3 max-w-2xl text-muted">{tekst.tipBody}</p>
      <a href={mailto(tekst.tipSubject)} className="mt-4 inline-block text-clay hover:underline">{tekst.tipCta}</a>
    </section>
  );
}
