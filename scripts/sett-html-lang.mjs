/**
 * Setter <html lang> i den statiske eksporten.
 * Rot-layouten kan ikke lese rute-segmentet i output:'export', så språket
 * skrives inn i ferdig HTML etter next build.
 *
 * /sv/ (Norge på svensk) -> sv
 * /en/ (Norge på engelsk) -> en
 * /se/ -> sv-SE, /de/ -> de-DE, /at/ -> de-AT, /gb/ -> en-GB, /ie/ -> en-IE
 * Norske bokmål-sider beholder nb.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const rot = join(process.cwd(), "out");

function langFor(rel) {
  const deler = rel.split(sep).filter(Boolean);
  // out/sv/index.html -> ["sv", "index.html"]
  const forste = deler[0] === "index.html" ? "" : deler[0];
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

const filer = walk(rot);
let endret = 0;
const teller = new Map();
for (const fil of filer) {
  const rel = relative(rot, fil);
  const lang = langFor(rel);
  teller.set(lang, (teller.get(lang) || 0) + 1);
  const tekst = readFileSync(fil, "utf8");
  const ny = tekst.replace(/<html\b([^>]*?)\blang="[^"]*"/, `<html$1lang="${lang}"`);
  if (ny === tekst && !tekst.includes(`<html`) ) continue;
  if (!/<html\b[^>]*\blang="/.test(tekst)) {
    throw new Error(`ingen html lang i ${rel}`);
  }
  if (ny !== tekst) {
    writeFileSync(fil, ny);
    endret++;
  }
}
console.log(`sett-html-lang: ${filer.length} HTML-filer, ${endret} endret`);
for (const [lang, n] of [...teller.entries()].sort()) console.log(`  ${lang}: ${n}`);
