"use client";

import { useSyncExternalStore } from "react";

const abonner = () => () => {};
const klient = () => new URLSearchParams(window.location.search).get("kommune") || "";
const server = () => "";

/** Viser valgt kommune på feriesider som ikke har filterpanel fordi de mangler tilbud. */
export function ValgtFerieKommune({ linjer }: { linjer: Record<string, string> }) {
  const k = useSyncExternalStore(abonner, klient, server);
  const linje = k && Object.prototype.hasOwnProperty.call(linjer, k) ? linjer[k] : null;
  if (!linje) return null;
  return (
    <p className="mt-4 rounded-[16px] border-2 border-ink bg-paper-2 px-4 py-3 font-display text-base font-semibold text-ink" data-kommune-ferie>
      {linje}
    </p>
  );
}
