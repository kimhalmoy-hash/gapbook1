import { STARLINK_VERVE } from "@/lib/starlink-verve.mjs";

/**
 * Diskret Starlink-verveboks for norske sider. Tegnes rett over bunnteksten, utenfor <main>,
 * så den ikke påvirker hovedinnholdet eller AdSense-plasseringene. Bare tekst og en lenkeknapp.
 */
export function StarlinkVerve() {
  const v = STARLINK_VERVE;
  return (
    <aside
      aria-label={v.merking}
      data-starlink-verve="no"
      data-nosnippet
      className="mx-auto mt-12 w-full max-w-[1120px] px-4 sm:mt-16 sm:px-6"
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
