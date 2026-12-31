/**
 * Sjekker at alle interne <a href>-lenker i den eksporterte HTML-en fører til bygde sider, filer
 * eller videresendinger i vercel.json som ender på en bygd side.
 *
 *   node scripts/sjekk-internlenker.mjs [--mappe out]
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROT = path.resolve(import.meta.dirname, "..");

function escapeReg(s) {
  return s.replace(/[.*+?^$|()[\]\\]/g, "\\$&");
}

function lagMonster(source) {
  const navn = [];
  let re = "";
  for (let i = 0; i < source.length; ) {
    const m = source.slice(i).match(/^:([A-Za-z0-9_]+)/);
    if (m) {
      i += m[0].length;
      navn.push(m[1]);
      if (source[i] === "(") {
        let dybde = 1;
        let j = i + 1;
        while (j < source.length && dybde) {
          if (source[j] === "(") dybde++;
          else if (source[j] === ")") dybde--;
          if (dybde) j++;
        }
        re += "(" + source.slice(i + 1, j) + ")";
        i = j + 1;
      } else if (source[i] === "*") {
        re += "(.*)";
        i++;
      } else if (source[i] === "+") {
        re += "(.+)";
        i++;
      } else {
        re += "([^/]+)";
      }
    } else {
      re += escapeReg(source[i]);
      i++;
    }
  }
  return { re: new RegExp("^" + re.replace(/\/$/, "") + "/?$"), navn };
}

function dekod(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function sjekkInternlenker(mappe, { redirects, siteUrl } = {}) {
  const rot = path.resolve(mappe);
  redirects ??= JSON.parse(fs.readFileSync(path.join(ROT, "vercel.json"), "utf8")).redirects || [];
  siteUrl ??= JSON.parse(fs.readFileSync(path.join(ROT, "config", "site.json"), "utf8")).url;
  const origin = new URL(siteUrl).origin;
  const filer = new Set();
  const ga = (dir) => {
    for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, d.name);
      if (d.isDirectory()) ga(full);
      else if (d.isFile()) filer.add("/" + path.relative(rot, full).split(path.sep).join("/"));
    }
  };
  ga(rot);

  const direkte = (p) => {
    let q = p;
    try { q = decodeURIComponent(p); } catch { return false; }
    if (filer.has(q)) return true;
    if (filer.has(q.replace(/\/$/, "") + "/index.html")) return true;
    return false;
  };

  const eksakte = new Map();
  const monstre = [];
  for (const r of redirects) {
    if (r.has || r.missing) continue;
    if (/[:*(]/.test(r.source)) monstre.push({ ...r, ...lagMonster(r.source) });
    else eksakte.set(r.source, r.destination);
  }

  const cache = new Map();
  const finnes = (p, dybde = 0) => {
    if (direkte(p)) return true;
    if (dybde > 5) return false;
    if (cache.has(p)) return cache.get(p);
    cache.set(p, false);
    let maal = eksakte.get(p);
    if (maal === undefined) {
      for (const r of monstre) {
        const m = p.match(r.re);
        if (!m) continue;
        maal = r.destination;
        r.navn.forEach((n, i) => {
          maal = maal.replace(new RegExp(":" + n + "(?:[*+])?"), () => m[i + 1] || "");
        });
        break;
      }
    }
    let ok = false;
    if (maal !== undefined) {
      try {
        const u = new URL(maal, origin + p);
        ok = u.origin !== origin ? true : finnes(u.pathname, dybde + 1);
      } catch {
        ok = false;
      }
    }
    cache.set(p, ok);
    return ok;
  };

  const feil = [];
  let lenker = 0;
  let sider = 0;
  for (const f of filer) {
    if (!f.endsWith(".html")) continue;
    sider++;
    const html = fs.readFileSync(path.join(rot, f), "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
    const grunn = origin + (f.endsWith("/index.html") ? f.slice(0, -"index.html".length) : f);
    for (const tag of html.matchAll(/<a\s[^>]*>/gi)) {
      const attr = tag[0].match(/\s+href\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
      if (!attr) continue;
      const href = dekod(attr[1] ?? attr[2] ?? "");
      if (!href || href.startsWith("#")) continue;
      let u;
      try {
        u = new URL(href, grunn);
      } catch {
        feil.push(f + " → ugyldig lenke " + href);
        continue;
      }
      if (u.origin !== origin) continue;
      lenker++;
      if (!finnes(u.pathname)) feil.push(f + " → intern lenke til side som ikke er bygget: " + href);
    }
  }
  return { feil, lenker, sider };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const i = args.indexOf("--mappe");
  const mappe = path.resolve(ROT, i >= 0 && args[i + 1] ? args[i + 1] : "out");
  const { feil, lenker, sider } = sjekkInternlenker(mappe);
  console.log("sjekk-internlenker: " + lenker + " interne lenker på " + sider + " HTML-sider, " + feil.length + " feil");
  if (feil.length) {
    for (const f of feil.slice(0, 40)) console.error(" - " + f);
    process.exit(1);
  }
  console.log("sjekk-internlenker: OK");
}
