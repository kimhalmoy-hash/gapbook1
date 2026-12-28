import { mailto } from "@/lib/katalog";
import { StarlinkVerve } from "@/components/StarlinkVerve";
import type { Copy } from "@/lib/i18n";

export function FremhevetSide({ tekst, starlink = 0 }: { tekst: Copy; starlink?: number }) {
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-[34px] font-bold leading-tight text-ink sm:text-[48px]">{tekst.featuredH1}</h1>
      <p className="mt-4 text-lg text-muted">{tekst.featuredIntro}</p>

      <StarlinkVerve antall={starlink} plass="topp" />

      <section className="mt-10 rounded-[22px] border-[2.5px] border-ink bg-card p-6">
        <h2 className="font-display text-2xl font-bold text-ink">{tekst.featuredGetTitle}</h2>
        <ul className="mt-4 grid gap-2.5 text-base text-ink">
          {tekst.featuredGet.map((linje) => (
            <li key={linje} className="flex items-start gap-2.5">
              <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full border border-ink bg-sun" aria-hidden="true" />
              <span>{linje}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 rounded-[22px] border-[2.5px] border-ink bg-card p-6">
        <h2 className="font-display text-2xl font-bold text-ink">{tekst.featuredStartTitle}</h2>
        <ol className="mt-4 grid gap-3 text-base text-ink">
          {tekst.featuredStart.map((linje, i) => (
            <li key={linje} className="flex items-start gap-3">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-sun font-display text-sm font-bold text-ink">
                {i + 1}
              </span>
              <span className="pt-0.5">{linje}</span>
            </li>
          ))}
        </ol>
        <a href={mailto(tekst.featuredSubject)} className="btn-primary mt-6 text-base">
          {tekst.featuredCta}
        </a>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold text-ink">{tekst.featuredFaqTitle}</h2>
        <div className="mt-4 grid gap-4">
          {tekst.featuredFaq.map((rad) => (
            <details key={rad.q} className="ticket p-5" open>
              <summary className="cursor-pointer font-display text-lg font-bold text-ink">{rad.q}</summary>
              <p className="mt-2 text-sm text-muted">{rad.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
