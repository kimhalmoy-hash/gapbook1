/**
 * W-019: samlet visning og filtrering av aktivitetstyper.
 * Endrer verken datafiler, typesider eller eksisterende nettadresser.
 */
export const FILTER_TYPER = {
  idrettsleir: { nb: "Idrett", sv: "Idrott", en: "Sports", de: "Sport", farge: "#FF9B7A" },
  fotballskole: { nb: "Fotball", sv: "Fotboll", en: "Football", de: "Fußball", farge: "#FF9B7A" },
  handball: { nb: "Håndball", sv: "Handboll", en: "Handball", de: "Handball", farge: "#FF9B7A" },
  turn: { nb: "Turn", sv: "Gymnastik", en: "Gymnastics", de: "Turnen", farge: "#FF9B7A" },
  "ski-og-is": { nb: "Ski og skøyter", sv: "Skidor och skridskor", en: "Skiing and skating", de: "Ski und Schlittschuh", farge: "#FF9B7A" },
  vannsport: { nb: "Svømming og vannsport", sv: "Simning och vattensport", en: "Swimming and watersports", de: "Schwimmen und Wassersport", farge: "#9DE3E0" },
  ridning: { nb: "Ridning", sv: "Ridning", en: "Horse riding", de: "Reiten", farge: "#FFB25C" },
  naturleir: { nb: "Natur og friluft", sv: "Natur och friluftsliv", en: "Nature and outdoors", de: "Natur und Outdoor", farge: "#7EDFA5" },
  "kreativt-verksted": { nb: "Kreativt, museum og bibliotek", sv: "Skapande, museum och bibliotek", en: "Creative arts, museums and libraries", de: "Kreatives, Museen und Bibliotheken", farge: "#FFE066" },
  scene: { nb: "Musikk, dans og teater", sv: "Musik, dans och teater", en: "Music, dance and theatre", de: "Musik, Tanz und Theater", farge: "#C9B6FF" },
  teknologi: { nb: "Koding, gaming og realfag", sv: "Programmering, spel och naturvetenskap", en: "Coding, gaming and science", de: "Programmieren, Gaming und Naturwissenschaften", farge: "#8ED6F7" },
  multiaktivitet: { nb: "Flere aktiviteter og leirer", sv: "Flera aktiviteter och läger", en: "Multiple activities and camps", de: "Mehrere Aktivitäten und Camps", farge: "#EFE9DC" },
};

const TYPE_TIL = {
  idrettsleir: ["idrettsleir"],
  fotballskole: ["idrettsleir", "fotballskole"],
  handball: ["idrettsleir", "handball"],
  turn: ["idrettsleir", "turn"],
  klatring: ["idrettsleir", "naturleir"],
  skikurs: ["idrettsleir", "ski-og-is"],
  skoyter: ["idrettsleir", "ski-og-is"],
  "ski-og-is": ["idrettsleir", "ski-og-is"],
  "skoyter-bading-apent-tilbud": ["idrettsleir", "ski-og-is", "vannsport"],
  svomming: ["vannsport"],
  seilleir: ["vannsport"],
  "vannsport-seilleir": ["vannsport"],
  vannsport: ["vannsport"],
  ridning: ["ridning"],
  rideleir: ["ridning"],
  naturleir: ["naturleir"],
  friluftsleir: ["naturleir"],
  overnattingsleir: ["multiaktivitet"],
  multiaktivitet: ["multiaktivitet"],
  "kreativt-verksted": ["kreativt-verksted"],
  "museum-ferieprogram": ["kreativt-verksted"],
  "bibliotek-ferieprogram": ["kreativt-verksted"],
  musikk: ["scene"],
  teater: ["scene"],
  dans: ["scene"],
  scene: ["scene"],
  "gaming-kodekurs": ["teknologi"],
  kodekurs: ["teknologi"],
  "gaming-koding": ["teknologi"],
  "realfag-forskerkurs": ["teknologi"],
  realfag: ["teknologi"],
  vitenskap: ["teknologi"],
  sjakk: ["teknologi"],
  teknologi: ["teknologi"],
};

/** Gamle ?type=-verdier oversettes til den samlede typen, slik at delte lenker fortsatt virker. */
export function normaliserType(type) {
  if (Object.prototype.hasOwnProperty.call(FILTER_TYPER, type)) return type;
  if (type === "skoyter-bading-apent-tilbud") return "ski-og-is";
  if (type === "klatring") return "idrettsleir";
  const mål = Object.prototype.hasOwnProperty.call(TYPE_TIL, type) ? TYPE_TIL[type] : null;
  if (!mål) return type;
  return mål.length > 1 && mål[0] === "idrettsleir" ? mål[1] : mål[0];
}

export function normaliserTyper(typer) {
  return [...new Set(typer.filter(Boolean).map(normaliserType))];
}

export function typeNavnFilter(nokkel, locale = "nb") {
  const t = Object.prototype.hasOwnProperty.call(FILTER_TYPER, nokkel) ? FILTER_TYPER[nokkel] : null;
  if (t) return t[locale] || t.nb;
  const s = String(nokkel || "").replace(/-/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const erTurn = (s) =>
  s.toLowerCase().split(/[^\p{L}]+/u).some((w) =>
    /^(?:sommer|vinter|påske|ekstra|extra|tropps|barne)?turn(?:skole|skolen|camp|camper|leir|leiren|kurs|forening|foreningen|hallen)?$/.test(w) ||
    /^(?:salto|saltouke|gymnastikk|gymnastics)/.test(w)
  );

/** Én leir kan høre til flere typer, f.eks. Idrett + Fotball. */
export function filterTyper(c) {
  const ut = new Set(Object.prototype.hasOwnProperty.call(TYPE_TIL, c.typeSlug) ? TYPE_TIL[c.typeSlug] : [c.typeSlug]);
  const tittel = String(c.tittel || "").toLowerCase();
  const tilbyder = String(c.tilbyder || "").toLowerCase();
  const idrett = c.typeSlug === "idrettsleir" || c.typeSlug === "fotballskole" || c.typeSlug === "turn";
  const fotballTittel = /fotball|fotboll|football|soccer/.test(tittel);
  const handballTittel = /håndball|hondball|handball|handboll/.test(tittel);
  const turnTittel = c.typeSlug === "turn" || (idrett && erTurn(tittel));
  const annenSport = handballTittel || turnTittel || /ishockey|hockey|innebandy|tennis|golf|volleyball|friidrett|klatring|basket/.test(tittel);

  if (fotballTittel || (c.typeSlug === "idrettsleir" && !annenSport && /fotball|fotboll|football|soccer|\bfk\b/.test(tilbyder))) {
    ut.add("idrettsleir");
    ut.add("fotballskole");
  }
  if (idrett && (handballTittel || (!fotballTittel && !turnTittel && !annenSport && /håndball|handball/.test(tilbyder)))) {
    ut.add("idrettsleir");
    ut.add("handball");
  }
  if (turnTittel) {
    ut.add("idrettsleir");
    ut.add("turn");
  }
  if (c.typeSlug === "idrettsleir" && /ishockey|kunstløp|skøyter|hockey/.test(tittel)) ut.add("ski-og-is");
  return [...ut];
}
