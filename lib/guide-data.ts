import { readFileSync } from "node:fs";
import path from "node:path";
import { parseGuide } from "@/lib/guide.mjs";
import type { Guide } from "@/lib/guide.mjs";
import { fyllVinterferieGuide } from "@/lib/vinterferie-guide.mjs";
import { fyllSommerleirGuide } from "@/lib/sommerleir-guide.mjs";
import { fyllPaskeGuide } from "@/lib/paske-guide.mjs";
import skoleruteJson from "@/data/skolerute.json";
import leirerJson from "@/data/leirer.json";

/** Sesongguider (nb) som utvider hubbene /vinterferie/, /sommerleir/ og /paskeferie/. Bare serversiden. */
const FILER = { vinter: "vinterferie-nb.md", sommer: "sommerleir-nb.md", paske: "paskeferie-nb.md" } as const;
const cache = new Map<string, Guide>();

export function guideFor(rute: { kind: string; locale: string; navn?: string; aar?: number }): Guide | null {
  if (rute.kind !== "sesong" || rute.locale !== "nb") return null;
  const fil = FILER[rute.navn as keyof typeof FILER];
  if (!fil) return null;
  let guide = cache.get(fil);
  if (!guide) {
    const raw = readFileSync(path.join(process.cwd(), "data", "guide-2027", fil), "utf8");
    let md = raw;
    if (fil.startsWith("vinterferie")) md = fyllVinterferieGuide(raw, skoleruteJson, leirerJson);
    else if (fil.startsWith("sommerleir")) md = fyllSommerleirGuide(raw, skoleruteJson, leirerJson);
    else if (fil.startsWith("paske")) md = fyllPaskeGuide(raw, skoleruteJson, leirerJson);
    guide = parseGuide(md);
    cache.set(fil, guide);
  }
  // Guiden gjelder ett år. Når hubben bytter år, faller siden tilbake til vanlig tekst.
  return guide.meta.aar === rute.aar ? guide : null;
}
