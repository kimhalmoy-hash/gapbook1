import { STARLINK_VERVE, visStarlinkPlass, type StarlinkPlass } from "@/lib/starlink-verve.mjs";

/**
 * Diskret Starlink-verveboks for norske sider. Står inne i <main>, rett etter hero/intro («topp»),
 * mellom innholdsseksjoner lenger ned («midt») og etter siste seksjon («bunn»). Bare tekst og en lenkeknapp.
 * Hvilke bokser som vises, avgjøres av starlinkVerveAntall i lib/starlink-verve.mjs.
 */
export function StarlinkVerve({ antall, plass }: { antall: number; plass: StarlinkPlass }) {
  if (!visStarlinkPlass(antall, plass)) return null;
  const v = STARLINK_VERVE;
  return (
    <aside
      aria-label={v.merking}
      data-starlink-verve="no"
      data-starlink-plass={plass}
      data-nosnippet
      className="mt-10 w-full sm:mt-12"
    >
      <div className="flex flex-col gap-4 rounded-[22px] border-2 border-ink/20 bg-card px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6">
        <div className="min-w-0">
          <p className="inline-flex rounded-full border border-ink/25 bg-paper-2 px-2.5 py-0.5 text-xs font-medium text-muted">{v.merking}</p>
          <p className="mt-2 font-display text-lg font-bold leading-snug text-ink sm:text-xl">{v.overskrift}</p>
          <p className="mt-1.5 max-w-3xl text-sm text-muted">{v.tekst}</p>
        </div>
        <a href={v.href} target={v.target} rel={v.rel} className="btn-outline shrink-0 self-start text-[15px] sm:self-center">
          {v.knapp}
        </a>
      </div>
    </aside>
  );
}
