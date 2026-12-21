import { LogoMark } from "@/components/Icons";
import { copy } from "@/lib/i18n";

export default function NotFound() {
  const tekst = copy("nb");
  return (
    <main className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6">
      <div className="panel-marine max-w-xl p-8">
        <div className="flex items-center gap-2.5">
          <LogoMark size={38} />
          <span className="font-display text-2xl font-bold text-ink">WeekSlot</span>
        </div>
        <h1 className="mt-6 font-display text-[34px] font-bold leading-tight text-ink sm:text-[44px]">{tekst.notFoundTitle}</h1>
        <p className="mt-3 text-base text-muted sm:text-lg">{tekst.notFoundBody}</p>
        <a href="/" className="btn-primary mt-6 text-base">
          Til forsiden
        </a>
      </div>
    </main>
  );
}
