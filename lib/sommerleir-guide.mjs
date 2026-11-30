/**
 * Fyller datatall i sommerleir-guiden fra kalenderfilen og tilbudslistene.
 */
import {
  delOpp,
  kommuneAntall,
  slugKart,
  utenSkoleruta,
  finnKommune,
  kildeLenker,
  tellMerkedager,
  gruppeEtter,
  fylkesTabell,
  tiStorsteTabell,
  fylkesLister,
  ogListe,
  periodeTekst,
  sesongGrupper,
  tilbudOppsummeringTekst,
  tilbudTallTekst,
  skolefriTekst,
  fyllPlassholdere,
} from "./feriekalender-guide.mjs";

const SESONG = "sommer2027";
const HREF = "/sommerleir/";

function statistikk(skolerute) {
  const slugs = slugKart(skolerute);
  const { verifisert, uavklart } = delOpp("sommer");
  const manglerSide = utenSkoleruta(verifisert, slugs);
  const start = gruppeEtter(verifisert, (r) => r.forsteUke);
  const slutt = gruppeEtter(verifisert, (r) => r.sisteUke);
  const spann = gruppeEtter(verifisert, (r) => r.ukeSpan);
  return {
    slugs,
    verifisert,
    uavklart,
    manglerSide,
    start,
    slutt,
    spann,
    landet: kommuneAntall(),
  };
}

function spannTekst(spann) {
  const par = [...spann.entries()].sort((a, b) => {
    const [a1, a2] = a[0].split("–").map(Number);
    const [b1, b2] = b[0].split("–").map(Number);
    return a1 - b1 || (a2 || a1) - (b2 || b1);
  });
  return ogListe(par.map(([span, liste]) => `${liste.length} med uke ${span}`));
}

function kalenderMarkdown(stat) {
  const { verifisert, uavklart, manglerSide, start, slutt, landet } = stat;
  const linjer = [];
  linjer.push("## Når er sommerferien 2027?");
  linjer.push("");
  linjer.push(
    `Listen har **${verifisert.length} kommuner** med bekreftet skolefri i sommerferien 2027, av ${landet} kommuner i landet.`,
  );
  if (uavklart.length) {
    linjer.push(
      `${ogListe(uavklart.map((r) => r.kommune))} er uavklart og er ikke med i listen.`,
    );
  }
  linjer.push(
    "Datoene under er bare fra kommuner der skoleruta er verifisert. Vi gjetter ikke uker. Ferieuker er regnet med WeekSlots regel: minst tre frie hverdager i uka.",
  );
  linjer.push("");

  const startUker = [...start.keys()].sort((a, b) => a - b);
  const sluttUker = [...slutt.keys()].sort((a, b) => a - b);
  const startBit = ogListe(startUker.map((u) => `uke ${u} i ${start.get(u).length} ${start.get(u).length === 1 ? "kommune" : "kommuner"}`));
  const sluttBit = ogListe(sluttUker.map((u) => `uke ${u} i ${slutt.get(u).length}`));
  linjer.push(
    `I de ${verifisert.length} verifiserte kommunene er første ferieuke ${startBit}. Siste ferieuke er ${sluttBit}. Ukespennet er ${spannTekst(stat.spann)}.`,
  );
  linjer.push("");

  const uke33 = slutt.get(33) || [];
  const manOns = tellMerkedager(uke33, 33, "man–ons");
  if (uke33.length) {
    linjer.push(
      `Uke 33 er siste ferieuke i ${uke33.length} kommuner. ${manOns} av dem har bare mandag–onsdag i uke 33 som ferie (16.–18. august 2027); skolen starter torsdag 19. august. Uke 33 er da merkedager, ikke en hel ferieuke.`,
    );
    linjer.push("");
  }

  const bergen = finnKommune(verifisert, "Bergen");
  const oslo = finnKommune(verifisert, "Oslo");
  if (bergen && oslo) {
    linjer.push(
      `Bergen og Oslo har samme periode: **${periodeTekst(bergen.fra, bergen.til)}** (uke ${bergen.ukeSpan}). Bergen er verifisert og er med i listen.`,
    );
    linjer.push("");
  }

  linjer.push("### Antall verifiserte kommuner per fylke");
  linjer.push("");
  linjer.push(fylkesTabell(verifisert));
  linjer.push("");
  linjer.push("### De ti største kommunene (offisiell kilde slik den står i kalenderfilen)");
  linjer.push("");
  linjer.push(tiStorsteTabell(verifisert, "ukeSpan"));
  linjer.push("");

  if (manglerSide.length) {
    linjer.push(
      `${ogListe(manglerSide.map((r) => r.kommune))} er med i listen, men har ikke egen side under /sommerleir/ eller /skoleruta/. Vi lenker bare til den offisielle kilden:`,
    );
    linjer.push("");
    for (const rad of manglerSide) {
      linjer.push(
        `- **${rad.kommune}** (${rad.fylke}): ${periodeTekst(rad.fra, rad.til)} (uke ${rad.ukeSpan}), ${kildeLenker(rad) || "offisiell kilde i kalenderfilen"}`,
      );
    }
    linjer.push("");
  }

  linjer.push("### Alle verifiserte kommuner, etter ukespenn og fylke");
  linjer.push("");
  const spannRekkefolge = [...stat.spann.entries()].sort((a, b) => {
    const [a1, a2] = a[0].split("–").map(Number);
    const [b1, b2] = b[0].split("–").map(Number);
    return a1 - b1 || (a2 || a1) - (b2 || b1) || b[1].length - a[1].length;
  });
  for (const [span, liste] of spannRekkefolge) {
    const typ = liste[0];
    const like = liste.every((r) => r.fra === typ.fra && r.til === typ.til);
    const typTekst = like ? periodeTekst(typ.fra, typ.til) : "ulike datoer";
    linjer.push(`#### Uke ${span} – ${liste.length} kommuner`);
    linjer.push("");
    if (like) linjer.push(`Skolefri ${typTekst} med mindre annet er nevnt.`);
    else linjer.push("Datoene varierer; avvik er skrevet etter kommunenavnet.");
    linjer.push("");
    linjer.push(fylkesLister(liste, like ? typ : null).trimEnd());
    linjer.push("");
  }

  linjer.push("## Usikre datoer og andre forbehold");
  linjer.push("");
  linjer.push(
    `- **Verifiserte kommuner er ${verifisert.length} av ${landet}.** Første ferieuke er ${ogListe(startUker.map((u) => `${u} i ${start.get(u).length}`))}; siste ferieuke er ${ogListe(sluttUker.map((u) => `${u} i ${slutt.get(u).length}`))}${manOns ? `, der ${manOns} har uke 33 bare man–ons` : ""}.`,
  );
  for (const rad of uavklart) {
    const slug = stat.slugs.get(rad.kommune);
    const skoleruta = slug ? ` Se [skoleruta for ${rad.kommune}](/skoleruta/${slug}/) uten å vise ukene som bekreftet.` : "";
    const merknad = vardøMerknad(rad);
    linjer.push(`- **${rad.kommune}** er uavklart og er ikke talt med.${merknad}${skoleruta} Det finnes ingen sommerleir-byside for ${rad.kommune}.`);
  }
  if (manglerSide.length) {
    linjer.push(
      `- **${ogListe(manglerSide.map((r) => r.kommune))}** er verifisert i kalenderfilen, men har ikke side under /skoleruta/ eller /sommerleir/. Vi lenker ikke til de adressene; bruk den offisielle kilden over.`,
    );
  }
  linjer.push("- Tilbud merket *forventet* skal ikke leses som bekreftede 2027-datoer. I listen under står merket i tittelen, og ukeangivelsen er skrevet «Ventet uke X (ikke bekreftet)». ");
  linjer.push("- **Færder** har skolerute- og sommerleirside under `/sommerleir/fardar/` og `/skoleruta/fardar/`.");
  linjer.push("- Ingen konkrete priser vises i guiden. Se pris hos arrangøren.");
  linjer.push("");
  return linjer.join("\n");
}

function vardøMerknad(rad) {
  const m = rad.merknad || "";
  const lov = m.match(/Lovdata[^;]*?(\d{1,2}\.\d{2})/i) || m.match(/Første skoledag (\d{1,2})\.0?(\d{1,2})/i);
  const kom = m.match(/kommunens[^;]*sier (\d{1,2})\.0?(\d{1,2})/i) || m.match(/sier (\d{1,2})\.0?(\d{1,2})/i);
  if (/18\.08/.test(m) && /19\.08/.test(m)) {
    return " Lovdata sier første skoledag 18. august, kommunens side sier 19. august.";
  }
  if (m) return ` ${kortMerknad(m)}`;
  return " Kildene er uenige om første skoledag.";
}

function kortMerknad(m) {
  const del = m.split("|").map((s) => s.trim()).find((s) => /uavklart|uenig|sier /i.test(s));
  return del ? del.replace(/^Utledet:[^|]*\|?\s*/, "") : "Kildene er uenige.";
}

function kategorierMarkdown(grupper) {
  const tell = (pred) => {
    const treff = grupper.filter(pred);
    return {
      bekreftet: treff.filter((g) => g.status !== "forventet").length,
      forventet: treff.filter((g) => g.status === "forventet").length,
    };
  };
  const tittel = (g) => g.medlemmer.map((m) => `${m.tittel} ${m.type || ""}`).join(" ").toLowerCase();
  const overnatting = tell((g) => /overnatting|sjøleir|feriekoloni/.test(tittel(g)));
  const dagleir = tell((g) => /\bdagleir\b/.test(tittel(g)));
  const ferieklubb = tell((g) => /ferieklubb|feriekoloni/.test(tittel(g)));
  const fotball = tell((g) => {
    const typ = (g.medlemmer[0].type || "").toLowerCase();
    const t = tittel(g);
    return typ === "fotballskole" || /fotballskole|fotballcamp|fotball camp/.test(t);
  });
  const linjer = [];
  linjer.push(
    `Tallene under er fra de ${grupper.length} tilbudene på [/sommerleir/](/sommerleir/). Et tilbud kan høre hjemme i mer enn én kategori (for eksempel «dagleir/overnatting»). Kategoriene er hentet fra tittel og type slik de står på WeekSlot.`,
  );
  linjer.push("");
  linjer.push("| Kategori | Bekreftet 2027 | Forventet | Slik det er telt |");
  linjer.push("|---|---:|---:|---|");
  linjer.push(`| Overnatting | ${overnatting.bekreftet} | ${overnatting.forventet} | Tittel eller type inneholder overnatting, sjøleir eller feriekoloni |`);
  linjer.push(`| Dagleir (uttrykt i tittelen) | ${dagleir.bekreftet} | ${dagleir.forventet} | Ordet «dagleir» står i tittelen |`);
  linjer.push(`| Ferieklubb / feriekoloni | ${ferieklubb.bekreftet} | ${ferieklubb.forventet} | Tittelen inneholder ferieklubb eller feriekoloni |`);
  linjer.push(`| Fotballskole / fotballcamp | ${fotball.bekreftet} | ${fotball.forventet} | Type fotballskole, eller tittelen inneholder fotballskole, fotballcamp eller «Fotball Camp» |`);
  linjer.push("");
  linjer.push(
    "De fleste øvrige tilbudene er ukekurs og dagtilbud uten ordet «dagleir» i tittelen (idrett, turn, koding, ridning på dagtid, museum og lignende). Det finnes også en typehub [fotballskole](/fotballskole/) (ikke indeksert); lenkene i listen under går til det enkelte tilbudet.",
  );
  return linjer.join("\n");
}

function faqMarkdown(stat) {
  const { verifisert, uavklart, landet } = stat;
  const startUker = [...stat.start.keys()].sort((a, b) => a - b);
  const sluttUker = [...stat.slutt.keys()].sort((a, b) => a - b);
  const oslo = finnKommune(verifisert, "Oslo");
  const bergen = finnKommune(verifisert, "Bergen");
  const utenDato = landet - verifisert.length - uavklart.length;
  const uavklartBit = uavklart.length
    ? ` ${ogListe(uavklart.map((r) => r.kommune))} er uavklart: ${uavklart.map((r) => vardøMerknad(r).trim().replace(/\.$/, "")).filter(Boolean).join(" ")} Vi viser ikke uker der.`
    : "";
  const linjer = [];
  linjer.push("## Ofte stilte spørsmål");
  linjer.push("");
  linjer.push("### Når er sommerferien 2027?");
  linjer.push("");
  linjer.push(
    `Det varierer mellom kommunene. Der skoleruta er bekreftet, viser vi ferieperioden over. I de ${verifisert.length} verifiserte kommunene er første ferieuke ${ogListe(startUker.map((u) => `uke ${u}`))}, og siste ferieuke er ${ogListe(sluttUker.map((u) => `uke ${u}`))}. Kommuner uten bekreftet dato vises når skoleruta er publisert.`,
  );
  linjer.push("");
  linjer.push("### Når er sommerferien i Oslo og Bergen i 2027?");
  linjer.push("");
  const osloA = oslo
    ? `I Oslo er ferieperioden ${periodeTekst(oslo.fra, oslo.til)} ${oslo.raw.fra.slice(0, 4)}, altså uke ${oslo.ukeSpan}. Kilde: ${kildeLenker(oslo) || "kommunelisten"}.`
    : "Oslo-datoen vises når skoleruta er verifisert.";
  const bergenA = bergen
    ? ` I Bergen er perioden den samme, ${periodeTekst(bergen.fra, bergen.til)} (uke ${bergen.ukeSpan}). Kilder: ${kildeLenker(bergen) || "kommunelisten"}.`
    : "";
  // Only say "den samme" if dates actually match
  let osloBergen;
  if (oslo && bergen && oslo.fra === bergen.fra && oslo.til === bergen.til) {
    osloBergen = `${osloA}${bergenA}`;
  } else if (oslo && bergen) {
    osloBergen = `${osloA} I Bergen er perioden ${periodeTekst(bergen.fra, bergen.til)} (uke ${bergen.ukeSpan}). Kilder: ${kildeLenker(bergen) || "kommunelisten"}.`;
  } else {
    osloBergen = osloA + bergenA;
  }
  linjer.push(osloBergen);
  linjer.push("");
  linjer.push("### Hvorfor mangler mange kommuner sommerdatoer?");
  linjer.push("");
  linjer.push(
    `Skoleruta for sommeren 2027 er ikke publisert ennå i ${utenDato} kommuner.${uavklartBit} Vi gjetter ikke uker. Når datoene er bekreftet, legger vi dem inn.`,
  );
  linjer.push("");
  linjer.push("### Hva er forskjellen på ukekurs, dagleir og overnattingsleir?");
  linjer.push("");
  linjer.push(
    "Ukekurs og dagleir er typisk på dagtid, noen halve dager og noen hele dager. Overnattingsleir innebærer at barnet bor på stedet en eller flere netter. Hva som tilbys, alder og tider står hos den enkelte arrangør. Se pris hos arrangøren.",
  );
  linjer.push("");
  linjer.push("### Hva betyr at et tilbud er merket forventet?");
  linjer.push("");
  linjer.push(
    "At WeekSlot har lagt inn et tilbud fordi arrangøren typisk har sommeraktivitet, men at 2027-datoen ennå ikke sto på arrangørens side da tilbudet sist ble sjekket. Ikke meld på ut fra forventet dato alene – åpne arrangørens side og se prisen der.",
  );
  linjer.push("");
  linjer.push("### Hvordan og når bør vi melde på?");
  linjer.push("");
  linjer.push(
    "Påmelding skjer direkte hos arrangøren, ikke hos WeekSlot. Noen åpner påmeldingen tidlig, ofte lenge før ferien starter. Sammenlign alder og tider på WeekSlot, se pris hos arrangøren, og sjekk alltid detaljene der før du melder på.",
  );
  linjer.push("");
  return linjer.join("\n");
}

export function fyllSommerleirGuide(md, rader, leirer, aar = 2027) {
  const stat = statistikk(rader);
  const grupper = sesongGrupper(leirer, `sommer${aar}`);
  return fyllPlassholdere(md, {
    kalender: kalenderMarkdown(stat).trim(),
    kategorier: kategorierMarkdown(grupper).trim(),
    tilbudOppsummering: tilbudOppsummeringTekst(grupper, HREF),
    faq: faqMarkdown(stat).trim(),
    tilbudTall: (kommune) => tilbudTallTekst(grupper, kommune),
    skolefri: (kommune) => {
      const rad = finnKommune(stat.verifisert, kommune);
      return skolefriTekst(rad, stat.slugs);
    },
  });
}
