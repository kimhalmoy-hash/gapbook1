/**
 * Fyller datatall i påskeguiden fra kalenderfilen og tilbudslistene.
 */
import {
  delOpp,
  kommuneAntall,
  slugKart,
  utenSkoleruta,
  finnKommune,
  kildeLenker,
  gruppeEtter,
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

const HREF = "/paskeferie/";

function statistikk(skolerute) {
  const slugs = slugKart(skolerute);
  const { verifisert, uavklart, ikkeFunnet } = delOpp("paske");
  return {
    slugs,
    verifisert,
    uavklart,
    ikkeFunnet,
    manglerSide: utenSkoleruta(verifisert, slugs),
    landet: kommuneAntall(),
    slutt: gruppeEtter(verifisert, (r) => r.til),
  };
}

function kalenderMarkdown(stat) {
  const { verifisert, uavklart, ikkeFunnet, manglerSide, landet, slutt } = stat;
  const linjer = [];
  linjer.push("## Når er påskeferien 2027?");
  linjer.push("");
  linjer.push(
    `Påskeferien 2027 starter mandag 22. mars (**uke 12**) i alle ${verifisert.length} kommuner der skoleruta er verifisert, og varer inn i **uke 13**. Skjærtorsdag er torsdag 25. mars, langfredag 26. mars, første påskedag søndag 28. mars og andre påskedag mandag 29. mars.`,
  );
  linjer.push("");
  const sluttDatoer = [...slutt.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const sluttBit = ogListe(
    sluttDatoer.map(([til, liste]) => `${periodeTekst(liste[0].fra, til)} i ${liste.length} ${liste.length === 1 ? "kommune" : "kommuner"}`),
  );
  linjer.push(
    `Listen har **${verifisert.length} kommuner** med bekreftet skolefri, av ${landet} kommuner i landet. Sluttdatoen er ${sluttBit}.`,
  );
  if (uavklart.length) {
    linjer.push(
      `${ogListe(uavklart.map((r) => r.kommune))} er uavklart og er ikke med i listen.`,
    );
  }
  if (ikkeFunnet.length) {
    linjer.push(
      `For ${ikkeFunnet.length} kommuner har vi ennå ikke funnet en verifisert påskedato for 2027. Vi gjetter ikke datoer.`,
    );
  }
  linjer.push("");

  const iveland = finnKommune(verifisert, "Iveland");
  if (iveland) {
    const slug = stat.slugs.get("Iveland");
    const lenke = slug ? ` (se [skoleruta for Iveland](/skoleruta/${slug}/))` : "";
    linjer.push(`Iveland er med i listen${lenke}.`);
    linjer.push("");
  }

  linjer.push("### De ti største kommunene (offisiell kilde slik den står i kalenderfilen)");
  linjer.push("");
  linjer.push(tiStorsteTabell(verifisert, "isoSpan"));
  linjer.push("");

  if (manglerSide.length) {
    linjer.push(
      `${ogListe(manglerSide.map((r) => r.kommune))} er med i listen, men har ikke egen side under /paskeferie/ eller /skoleruta/. Vi lenker bare til den offisielle kilden der det trengs.`,
    );
    linjer.push("");
  }

  linjer.push("### Alle verifiserte kommuner, etter sluttdato og fylke");
  linjer.push("");
  for (const [til, liste] of sluttDatoer) {
    const typ = liste[0];
    linjer.push(`#### Til og med ${til.slice(8).replace(/^0/, "")}. ${mnd(til)} – ${liste.length} kommuner`);
    linjer.push("");
    linjer.push(`Skolefri ${periodeTekst(typ.fra, typ.til)} (starter uke ${typ.isoFra}, varer inn i uke ${typ.isoTil}).`);
    linjer.push("");
    linjer.push(fylkesLister(liste, typ).trimEnd());
    linjer.push("");
  }

  linjer.push("## Usikre datoer og andre forbehold");
  linjer.push("");
  linjer.push(
    `- **Verifiserte kommuner er ${verifisert.length} av ${landet}.** Alle starter 22. mars (uke 12) og varer inn i uke 13.`,
  );
  for (const rad of uavklart) {
    const slug = stat.slugs.get(rad.kommune);
    const skoleruta = slug ? ` Se [skoleruta for ${rad.kommune}](/skoleruta/${slug}/) uten å vise ukene som bekreftet.` : "";
    linjer.push(`- **${rad.kommune}** er uavklart fordi kildene er motstridende, og er ikke talt med.${skoleruta}`);
  }
  if (ikkeFunnet.length) {
    linjer.push(
      `- Skoleruta for påskeferien 2027 er ikke funnet i offisiell kilde for **${ikkeFunnet.length} kommuner**. Når datoene er bekreftet, legger vi dem inn.`,
    );
  }
  linjer.push("- Alle påsketilbudene på WeekSlot er merket *forventet* så lenge 2027-datoen ikke er publisert hos arrangøren. De skal ikke leses som bekreftede 2027-datoer.");
  linjer.push("- **Færder** har skoleruteside under `/skoleruta/fardar/`. Det lenkes ikke til en byside under /paskeferie/ for Færder.");
  linjer.push("- Ingen konkrete priser vises i guiden. Se pris hos arrangøren.");
  linjer.push("");
  return linjer.join("\n");
}

function mnd(iso) {
  return ["", "januar", "februar", "mars", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "desember"][Number(iso.slice(5, 7))];
}

function faqMarkdown(stat) {
  const { verifisert, uavklart, ikkeFunnet } = stat;
  const oslo = finnKommune(verifisert, "Oslo");
  const bergen = finnKommune(verifisert, "Bergen");
  const stavanger = finnKommune(verifisert, "Stavanger");
  const bySetning = (rad, navn) => {
    if (!rad) return "";
    const kilde = kildeLenker(rad) || "kommunelisten";
    return `I ${navn} er perioden ${periodeTekst(rad.fra, rad.til)} ${rad.fra.slice(0, 4)} (kilde: ${kilde}).`;
  };
  let byer = [];
  if (oslo) byer.push(bySetning(oslo, "Oslo"));
  if (bergen && stavanger && bergen.fra === stavanger.fra && bergen.til === stavanger.til) {
    const kilder = [kildeLenker(bergen), kildeLenker(stavanger)].filter(Boolean).join(" og ");
    byer.push(
      `I Bergen og Stavanger er perioden ${periodeTekst(bergen.fra, bergen.til)} ${bergen.fra.slice(0, 4)} (kilder: ${kilder || "kommunelisten"}).`,
    );
  } else {
    if (bergen) byer.push(bySetning(bergen, "Bergen"));
    if (stavanger) byer.push(bySetning(stavanger, "Stavanger"));
  }

  const linjer = [];
  linjer.push("## Ofte stilte spørsmål");
  linjer.push("");
  linjer.push("### Er påskeferien samme uke i hele Norge?");
  linjer.push("");
  linjer.push(
    `I 2027 starter påskeferien mandag 22. mars (uke 12) i alle kommuner der skoleruta er verifisert. Perioden varer inn i uke 13. Sluttdatoen er ${ogListe(
      [...stat.slutt.keys()].sort().map((til) => `${Number(til.slice(8))}. ${mnd(til)}`),
    )}, avhengig av kommunen. Datoene i denne guiden gjelder bare kommuner der skoleruta er lagt inn og verifisert på WeekSlot.`,
  );
  linjer.push("");
  linjer.push("### Når er skjærtorsdag og påske i 2027?");
  linjer.push("");
  linjer.push(
    "Skjærtorsdag er torsdag 25. mars, langfredag 26. mars, første påskedag søndag 28. mars og andre påskedag mandag 29. mars. Kilde: [helligdagsloven](https://lovdata.no/dokument/NL/lov/1995-02-24-12).",
  );
  linjer.push("");
  linjer.push("### Når er påskeferien i Oslo, Bergen og Stavanger i 2027?");
  linjer.push("");
  linjer.push(byer.join(" "));
  linjer.push("");
  linjer.push("### Hva betyr at et tilbud er merket forventet?");
  linjer.push("");
  linjer.push(
    "At WeekSlot har lagt inn et tilbud fordi arrangøren typisk har påskeaktivitet, men at 2027-datoen ennå ikke sto på arrangørens side da tilbudet sist ble sjekket. Ikke meld på ut fra forventet dato alene – åpne arrangørens side og se prisen der.",
  );
  linjer.push("");
  linjer.push("### Hvordan og når bør vi melde på?");
  linjer.push("");
  linjer.push(
    "Påmelding skjer direkte hos arrangøren, ikke hos WeekSlot. Sammenlign alder og tider på WeekSlot, se pris hos arrangøren, og gå videre til arrangørens egen side. Sjekk alltid detaljene der før du melder på.",
  );
  linjer.push("");
  linjer.push("### Hvorfor mangler noen kommuner påskedatoer?");
  linjer.push("");
  linjer.push(
    `Skoleruta for påskeferien 2027 er ikke funnet i offisiell kilde for ${ikkeFunnet.length} kommuner.${
      uavklart.length ? ` ${ogListe(uavklart.map((r) => r.kommune))} har status uavklart fordi kildene er motstridende.` : ""
    } Vi gjetter ikke datoer. Når datoene er bekreftet, legger vi dem inn.`,
  );
  linjer.push("");
  return linjer.join("\n");
}

export function fyllPaskeGuide(md, rader, leirer, aar = 2027) {
  const stat = statistikk(rader);
  const grupper = sesongGrupper(leirer, `paske${aar}`);
  return fyllPlassholdere(md, {
    kalender: kalenderMarkdown(stat).trim(),
    tilbudOppsummering: tilbudOppsummeringTekst(grupper, HREF),
    faq: faqMarkdown(stat).trim(),
    tilbudTall: (kommune) => tilbudTallTekst(grupper, kommune),
    skolefri: (kommune) => {
      const rad = finnKommune(stat.verifisert, kommune);
      return skolefriTekst(rad, stat.slugs, { isoUker: true, innIUke: true });
    },
  });
}
