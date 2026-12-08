/**
 * Setter <html lang> i den statiske eksporten.
 * Rot-layouten kan ikke lese rute-segmentet i output:'export', så språket
 * skrives inn i ferdig HTML etter next build.
 *
 * Vercel (Next.js-preset) serverer den prerendrede HTML-en fra
 * .next/server/app (de.html, de/bayern.html ...), ikke out/ (de/index.html).
 * Derfor skrives begge mapper om.
 *
 * /sv/ (Norge på svensk) -> sv
 * /en/ (Norge på engelsk) -> en
 * /se/ -> sv-SE, /de/ -> de-DE, /at/ -> de-AT, /gb/ -> en-GB, /ie/ -> en-IE
 * Norske bokmål-sider beholder nb.
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const mapper = [
  { navn: "out", sti: join(process.cwd(), "out"), pakrevd: true },
  { navn: ".next/server/app", sti: join(process.cwd(), ".next", "server", "app"), pakrevd: false },
];

function langFor(rel) {
  const deler = rel.split(sep).filter(Boolean);
  // out/sv/index.html -> ["sv", "index.html"]; .next/server/app/sv.html -> ["sv.html"]
  let forste = deler[0] ?? "";
  if (deler.length === 1) forste = forste.replace(/\.html$/, "");
  if (forste === "index") forste = "";
  if (forste === "sv") return "sv";
  if (forste === "en") return "en";
  if (forste === "se") return "sv-SE";
  if (forste === "de") return "de-DE";
  if (forste === "at") return "de-AT";
  if (forste === "gb") return "en-GB";
  if (forste === "ie") return "en-IE";
  return "nb";
}

function walk(dir, acc = []) {
  for (const navn of readdirSync(dir)) {
    const sti = join(dir, navn);
    if (statSync(sti).isDirectory()) walk(sti, acc);
    else if (navn.endsWith(".html")) acc.push(sti);
  }
  return acc;
}

for (const mappe of mapper) {
  if (!existsSync(mappe.sti)) {
    if (mappe.pakrevd) throw new Error(`mangler ${mappe.navn}`);
    console.log(`sett-html-lang: ${mappe.navn} finnes ikke, hopper over`);
    continue;
  }
  const filer = walk(mappe.sti);
  let endret = 0;
  const teller = new Map();
  for (const fil of filer) {
    const rel = relative(mappe.sti, fil);
    const lang = langFor(rel);
    teller.set(lang, (teller.get(lang) || 0) + 1);
    const tekst = readFileSync(fil, "utf8");
    if (!/<html\b[^>]*\blang="/.test(tekst)) {
      // Interne Next-filer uten <html lang> (f.eks. _global-error) hoppes over i .next.
      if (!mappe.pakrevd) continue;
      throw new Error(`ingen html lang i ${mappe.navn}/${rel}`);
    }
    const ny = tekst.replace(/<html\b([^>]*?)\blang="[^"]*"/, `<html$1lang="${lang}"`);
    if (ny !== tekst) {
      writeFileSync(fil, ny);
      endret++;
    }
  }
  console.log(`sett-html-lang: ${mappe.navn}: ${filer.length} HTML-filer, ${endret} endret`);
  for (const [lang, n] of [...teller.entries()].sort()) console.log(`  ${lang}: ${n}`);
}
