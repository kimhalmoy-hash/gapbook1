/**
 * Sjekker den eksporterte HTML-en (mappen out/ etter `next build`). Kjøres automatisk som siste steg i `npm run build`.
 *
 *   node scripts/sjekk-eksport.mjs [--mappe out] [--streng] [--baseline tests/fixtures/sitemap-main-558c160.txt]
 *
 * Alltid: ads.txt og personvernsidene.
 * Bryter AV: ingen Google-kode, ingen samtykkeoppsett (Consent Mode/gtag/footerlenke), ingen utgiver-ID og ingen annonseplasser i noen fil.
 * Bryter PÅ: Consent Mode (alt denied, før alle tredjepartsskript i <head>), AdSense-taggen som eneste lastepunkt rett etter (ingen egen Funding Choices-tag) og footerlenken «Samtykkeinnstillinger».
 * Bryter PÅ: plasser bare der plasseringskart.md tillater, merket, maks tre, ingen annonseforespørsel i HTML-en.
 * --baseline: alle URL-ene i fila må fortsatt stå i sitemap.xml (ingen indekserbare URL-er forsvinner).
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { adsenseAktiv, MAKS_PLASSER } from "../lib/annonser.mjs";
import { CONSENT_DEFAULT_SCRIPT } from "../lib/samtykke.mjs";
import site from "../config/site.json" with { type: "json" };
import { sjekkHubber } from "./sjekk-hubber.mjs";
import { sjekkInternlenker } from "./sjekk-internlenker.mjs";

const ROT = path.resolve(import.meta.dirname, "..");
const args = process.argv.slice(2);
const arg = (navn) => {
  const i = args.indexOf(navn);
  return i >= 0 ? args[i + 1] : null;
};
const mappe = path.resolve(ROT, arg("--mappe") || "out");
const baseline = arg("--baseline");
const feil = [];
const krev = (ok, melding) => {
  if (!ok) feil.push(melding);
};

function filer(dir) {
  const ut = [];
  for (const navn of readdirSync(dir)) {
    const full = path.join(dir, navn);
    if (statSync(full).isDirectory()) ut.push(...filer(full));
    else ut.push(full);
  }
  return ut;
}

const alle = filer(mappe);
// Bryterstilling avleses fra eksporten (Funding Choices-tagen ligger bare i <head> med bryteren PÅ).
// Med --streng (brukes av `npm run build`) må den stemme med konfigurasjonen.
const funnetPa = alle.some((f) => f.endsWith("index.html") && readFileSync(f, "utf8").includes("adsbygoogle.js?client=ca-pub-5902367729233688"));
const streng = args.includes("--streng");
const pa = streng ? adsenseAktiv() : funnetPa;
if (streng) krev(funnetPa === pa, `eksporten er bygget med bryteren ${funnetPa ? "PÅ" : "AV"}, konfigurasjonen sier ${pa ? "PÅ" : "AV"}`);
const rel = (f) => "/" + path.relative(mappe, f).replaceAll(path.sep, "/");
const html = alle.filter((f) => f.endsWith(".html"));
krev(html.length > 100, `uventet få HTML-filer: ${html.length}`);

// ads.txt
const adsTxt = readFileSync(path.join(mappe, "ads.txt"), "utf8");
krev(adsTxt.trim() === "google.com, pub-5902367729233688, DIRECT, f08c47fec0942fa0", "ads.txt har feil innhold");

// Personvernsidene
const PERSONVERN = { nb: "/personvern/index.html", sv: "/sv/integritet/index.html", en: "/en/privacy/index.html" };
const SAMTYKKE_TEKST = { nb: "Samtykkeinnstillinger", sv: "Samtyckesinställningar", en: "Consent settings" };
for (const [lang, sti] of Object.entries(PERSONVERN)) {
  const f = path.join(mappe, sti);
  let tekst = "";
  try {
    tekst = readFileSync(f, "utf8");
  } catch {
    feil.push(`personvernside mangler: ${sti}`);
    continue;
  }
  krev(tekst.includes('<div lang="' + lang), `${sti}: feil språk`);
  if (pa) krev(tekst.includes(">" + SAMTYKKE_TEKST[lang] + "</a>"), `${sti}: lenken ${SAMTYKKE_TEKST[lang]} mangler`);
  krev(/<h2[^>]*>/.test(tekst), `${sti}: ser ikke ut som den nye teksten (ingen overskrifter)`);
}

// Tomme-liste-tekstene, til sjekken av plasser
const i18n = readFileSync(path.join(ROT, "lib", "i18n.ts"), "utf8");
const tomTekster = [...i18n.matchAll(/^\s+empty: "([^"]+)",$/gm)].map((m) => m[1]);
krev(tomTekster.length === 3, `fant ${tomTekster.length} empty-tekster i i18n.ts, forventet 3`);

// Med bryteren AV skal verken HTML eller andre filer inneholde noe fra Google, noe samtykkeoppsett eller utgiver-ID.
const ANNONSE_KODE =
  /adsbygoogle|pagead2|googlesyndication|fundingchoices|googlefc|googletag|gtag\(|dataLayer|ad_storage|ad_user_data|ad_personalization|analytics_storage|ca-pub|pub-5902367729233688/i;
const ANNONSE_HTML = /data-annonse|class="annonse|annonse-merke/;
const ANNONSE_ETIKETT = />(Annonse|Annons|Advertisement)<|aria-label="(Annonse|Annons|Advertisement)"/;
const ETIKETT = { nb: "Annonse", sv: "Annons", en: "Advertisement" };
let medPlasser = 0;
let antallPlasser = 0;
let medFlereTilbud = 0;
let leirSider = 0;
let leirMedPlass = 0;

// «Flere tilbud i kommunen» skal bare lenke til indekserbare sider (de som står i sitemap.xml).
const sitemapUrler = new Set([...readFileSync(path.join(mappe, "sitemap.xml"), "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));

for (const f of html) {
  const sti = rel(f);
  const kilde = readFileSync(f, "utf8");
  const er404 = sti === "/404.html" || sti.startsWith("/_not-found/");
  const noindex = /<meta name="robots" content="noindex/.test(kilde);

  if (pa) {
    // Consent Mode: standard denied, før første tredjepartsskript
    const headSlutt = kilde.indexOf("</head>");
    const head = headSlutt > 0 ? kilde.slice(0, headSlutt) : kilde;
    const standardPos = head.indexOf(CONSENT_DEFAULT_SCRIPT);
    krev(standardPos >= 0, `${sti}: Consent Mode-standard mangler i <head>`);
    // Next legger egne async-chunks (eget domene) øverst i <head>. Kravet er at ingen tredjepartsskript kommer før.
    const forsteEkstern = head.search(/<script[^>]*\ssrc="(?:https?:)?\/\//);
    krev(forsteEkstern < 0 || standardPos < forsteEkstern, `${sti}: Consent Mode-standard står ikke før første tredjepartsskript`);
    // Footerlenken
    if (kilde.includes("<footer")) {
      krev(kilde.includes('href="#samtykkeinnstillinger"'), `${sti}: footerlenken Samtykkeinnstillinger mangler`);
    }
  }

  const erLeir = /^\/(sv\/|en\/)?leir\/[^/]+\/index\.html$/.test(sti);
  const flereSeksjoner = [...kilde.matchAll(/<section class="mt-12" data-flere-tilbud[^>]*>([\s\S]*?)<\/section>/g)].map((m) => m[1]);
  if (erLeir) leirSider++;
  if (flereSeksjoner.length) {
    medFlereTilbud++;
    krev(erLeir, `${sti}: «Flere tilbud» på en side som ikke er leirdetalj`);
    krev(flereSeksjoner.length <= 2, `${sti}: flere enn to «Flere tilbud»-seksjoner`);
    const selv = site.url + sti.replace(/index.html$/, "");
    const lang = kilde.match(/<div lang="([a-z]{2})/)?.[1] || "nb";
    for (const seksjon of flereSeksjoner) {
      const href = [...seksjon.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
      krev(href.length > 0, `${sti}: tom «Flere tilbud»-seksjon`);
      krev(href.length <= 6, `${sti}: mer enn seks lenker i «Flere tilbud»`);
      krev(!/<button|signup|Meld på|Se hos arrangøren/.test(seksjon), `${sti}: påmeldingslenke i «Flere tilbud»`);
      for (const h of href) {
        const abs = site.url + h;
        krev(h.startsWith(lang === "nb" ? "/leir/" : `/${lang}/leir/`), `${sti}: «Flere tilbud» lenker utenfor leirsidene på samme språk: ${h}`);
        krev(sitemapUrler.has(abs), `${sti}: «Flere tilbud» lenker til side som ikke er indekserbar: ${h}`);
        krev(abs !== selv, `${sti}: «Flere tilbud» lenker til siden selv`);
      }
      krev(new Set(href).size === href.length, `${sti}: duplikate lenker i «Flere tilbud»`);
    }
  }

  const plasser = [...kilde.matchAll(/data-annonse-plass="([^"]+)"/g)].map((m) => m[1]);
  if (erLeir && plasser.length) leirMedPlass++;
  antallPlasser += plasser.length;
  if (plasser.length) medPlasser++;

  if (!pa) {
    krev(!ANNONSE_HTML.test(kilde), `${sti}: annonseplass-markup i HTML med bryteren AV`);
    krev(!ANNONSE_KODE.test(kilde), `${sti}: Google-/samtykke-/annonsekode i HTML med bryteren AV (${kilde.match(ANNONSE_KODE)?.[0]})`);
    krev(!ANNONSE_ETIKETT.test(kilde), `${sti}: annonsemerke i HTML med bryteren AV`);
    krev(!kilde.includes("<footer") || !kilde.includes('id="samtykkeinnstillinger"'), `${sti}: samtykkelenke i footeren med bryteren AV`);
    krev(plasser.length === 0, `${sti}: annonseplass med bryteren AV`);
    continue;
  }

  // PÅ
  krev(!/<ins[^>]*adsbygoogle/.test(kilde), `${sti}: annonse-element i HTML-en (skal først komme etter samtykke)`);
  krev(!/<script[^>]*\ssrc="[^"]*adsbygoogle/.test(kilde), `${sti}: adsbygoogle.js som <script src> i HTML-en (skal settes inn fra inline-skriptet etter consent-standarden)`);
  krev(!/fundingchoices|googlefcPresent/.test(kilde), `${sti}: egen Funding Choices-tag (AdSense-taggen er eneste lastepunkt)`);
  {
    const head = kilde.slice(0, Math.max(kilde.indexOf("</head>"), 0) || kilde.length);
    const tagPos = head.indexOf("adsbygoogle.js?client=ca-pub-5902367729233688");
    krev((head.match(/adsbygoogle\.js\?client=/g) || []).length === 1, `${sti}: AdSense-taggen skal stå nøyaktig én gang i <head>`);
    krev(tagPos > head.indexOf(CONSENT_DEFAULT_SCRIPT) && head.indexOf(CONSENT_DEFAULT_SCRIPT) >= 0, `${sti}: AdSense-taggen står ikke etter consent-standarden`);
    krev(!/data-ad-client=/.test(head), `${sti}: uventet data-ad-client i <head>`);
  }
  krev(!/data-ad-format="auto"|enable_page_level_ads|google_ad_client/.test(kilde), `${sti}: Auto ads`);
  if (!plasser.length) continue;
  krev(plasser.length <= MAKS_PLASSER, `${sti}: ${plasser.length} plasser, maks ${MAKS_PLASSER}`);
  krev(!er404, `${sti}: annonseplass på 404`);
  krev(!noindex, `${sti}: annonseplass på noindex-side`);
  krev(!/^\/(sv\/|en\/)?arrangor\//.test(sti), `${sti}: annonseplass på /arrangor/`);
  krev(!Object.values(PERSONVERN).includes(sti), `${sti}: annonseplass på personvernside`);
  const synlig = kilde.replace(/<script[\s\S]*?<\/script>/g, "");
  krev(!tomTekster.some((t) => synlig.includes(t)), `${sti}: annonseplass på side med tom liste`);
  const lang = kilde.match(/<div lang="([a-z]{2})/)?.[1] || "nb";
  const merker = [...kilde.matchAll(/<p class="annonse-merke">([^<]+)<\/p>/g)].map((m) => m[1]);
  krev(merker.length === plasser.length && merker.every((m) => m === ETIKETT[lang]), `${sti}: annonseplassene er ikke merket «${ETIKETT[lang]}»`);
  const h1 = kilde.indexOf("<h1");
  const forste = kilde.indexOf("data-annonse-plass");
  krev(h1 >= 0 && forste > h1, `${sti}: annonseplass før H1`);
  krev(kilde.includes("<header") ? forste > kilde.indexOf("</header>") : true, `${sti}: annonseplass i headeren`);
  krev(!/<a[^>]*>[^<]*<\/a><aside[^>]*data-annonse-plass/.test(kilde), `${sti}: annonse rett etter en lenke`);
  if (erLeir) {
    // Leirdetalj: aldri annonse før en innholdsseksjon, og to annonser aldri rett etter hverandre.
    const forstePlass = kilde.indexOf("data-annonse-plass");
    const forsteInnhold = Math.min(...[kilde.indexOf("data-flere-tilbud"), kilde.indexOf('<h2 class="font-serif text-2xl">')].filter((i) => i >= 0));
    krev(Number.isFinite(forsteInnhold) && forsteInnhold < forstePlass, `${sti}: leirdetalj har annonse uten innholdsseksjon foran`);
    krev(!/<\/aside><aside/.test(kilde), `${sti}: to annonser rett etter hverandre`);
  }
}

if (!pa) {
  // Også i JS-bunten og alt annet (unntatt ads.txt, som skal ha utgiver-ID-en): ingenting med bryteren AV.
  for (const f of alle.filter((x) => !x.endsWith(".html") && /\.(js|css|txt|xml|json|map)$/.test(x))) {
    if (rel(f) === "/ads.txt") continue;
    const t = readFileSync(f, "utf8");
    krev(!ANNONSE_KODE.test(t), `${rel(f)}: Google-/samtykke-/annonsekode med bryteren AV (${t.match(ANNONSE_KODE)?.[0]})`);
  }
}

// Sitemap mot baseline: sammenlign stier, så et bytte av vertsnavn ikke teller som tapt URL.
const stiAv = (url) => new URL(url).pathname;
let sitemapInfo = "";
if (baseline) {
  const lesStier = (tekst) => {
    const loc = [...tekst.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const rader = loc.length ? loc : tekst.split("\n").filter(Boolean);
    return new Set(rader.map(stiAv));
  };
  const na = lesStier(readFileSync(path.join(mappe, "sitemap.xml"), "utf8"));
  const gammel = lesStier(readFileSync(path.resolve(ROT, baseline), "utf8"));
  const borte = [...gammel].filter((u) => !na.has(u));
  const nye = [...na].filter((u) => !gammel.has(u));
  sitemapInfo = `sitemap: baseline ${gammel.size}, nå ${na.size}, borte ${borte.length}, nye ${nye.length}`;
  krev(borte.length === 0, `${borte.length} indekserbare URL-er mangler i sitemap: ${borte.slice(0, 5).join(", ")}`);
}

// Ingen apex-URL (https://weekslot.com uten www) i eksporten. E-post som kontakt@weekslot.com er greit.
const APEX = /https:\/\/(?!www\.)weekslot\.com/;
for (const f of alle) {
  if (f.includes(`${path.sep}node_modules${path.sep}`)) continue;
  const t = readFileSync(f, "utf8");
  const treff = t.match(APEX);
  krev(!treff, `${rel(f)}: apex-URL uten www (${treff?.[0]})`);
}
// Hub-robots i bygget og sitemap mot forventede indekserbare/tilbakeholdte hubber (Idees beslutning 16.12.2026 kl. 21:09).
for (const f of sjekkHubber(mappe)) krev(false, `hubber: ${f}`);

// W-023: tilleggskontroll. Alle interne lenker skal føre til en bygd side eller en fungerende videresending.
{
  const intern = sjekkInternlenker(mappe);
  for (const f of intern.feil) krev(false, f);
  console.log("sjekk-internlenker: " + intern.lenker + " interne lenker på " + intern.sider + " HTML-sider, " + intern.feil.length + " feil");
}

const robotsTxt = readFileSync(path.join(mappe, "robots.txt"), "utf8");
krev(!/^Host:/m.test(robotsTxt), "robots.txt: Host-linja skal være borte");
krev(robotsTxt.includes(`Sitemap: ${site.url}/sitemap.xml`), `robots.txt: Sitemap skal peke på ${site.url}/sitemap.xml`);


console.log(
  `sjekk-eksport: ${html.length} HTML-filer, bryter ${pa ? "PÅ" : "AV"}, ${antallPlasser} annonseplasser på ${medPlasser} sider, «Flere tilbud» på ${medFlereTilbud} av ${leirSider} leirsider (${leirMedPlass} med annonseplass)${sitemapInfo ? ", " + sitemapInfo : ""}`,
);
if (feil.length) {
  console.error(`sjekk-eksport: ${feil.length} feil`);
  for (const f of feil.slice(0, 40)) console.error(" - " + f);
  process.exit(1);
}
console.log("sjekk-eksport: OK");
