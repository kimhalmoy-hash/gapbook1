/**
 * W-016 punkt 4: norske tillegg i navnene på landsidene (SE, DE, AT, GB, IE) oversettes til sidens språk.
 * Bare visningen endres. Datafilene står som de er.
 * Tysk gjelder de-DE og de-AT, engelsk gjelder en-GB og en-IE, svensk gjelder sv-SE.
 */

const L = "(?<![\\p{L}\\p{N}])";
const R = "(?![\\p{L}\\p{N}])";
const ord = (w) => new RegExp(L + w + R, "giu");

/** Fraser først, deretter enkeltord. Hver rad: [regex, de, sv, en]. Små forbokstaver beholdes fra originalen. */
const REGLER = [
  [ord("med overnatting"), "mit Übernachtung", "med övernattning", "with overnight stay"],
  [ord("uten overnatting"), "ohne Übernachtung", "utan övernattning", "without overnight stay"],
  [ord("to uker"), "zwei Wochen", "två veckor", "two weeks"],
  [ord("tre uker"), "drei Wochen", "tre veckor", "three weeks"],
  [ord("én uke"), "eine Woche", "en vecka", "one week"],
  [ord("strøm- og skjermfritt"), "strom- und bildschirmfrei", "ström- och skärmfritt", "no electricity or screens"],
  [ord("juniorakademi for blåsere"), "Juniorakademie für Bläser", "juniorakademi för blåsare", "junior academy for wind players"],
  [ord("flere idretter"), "mehrere Sportarten", "flera idrotter", "several sports"],
  [ord("gymnastikk på hesteryggen"), "Gymnastik auf dem Pferderücken", "gymnastik på hästryggen", "gymnastics on horseback"],
  [ord("irskspråklig aktivitetsleir i påsken"), "irischsprachiges Aktivcamp in den Osterferien", "irländskspråkigt aktivitetsläger på påsklovet", "Irish-language activity camp at Easter"],
  [ord("bare torsdag og fredag bookbare"), "nur Donnerstag und Freitag buchbar", "bara torsdag och fredag bokningsbara", "only Thursday and Friday bookable"],
  [ord("for unge med lærevansker"), "für junge Menschen mit Lernschwierigkeiten", "för unga med inlärningssvårigheter", "for young people with learning difficulties"],
  [ord("engelsk for tenåringer"), "Englisch für Teenager", "engelska för tonåringar", "English for teenagers"],
  [ord("engelsk med kunst eller sport"), "Englisch mit Kunst oder Sport", "engelska med konst eller sport", "English with art or sport"],
  [ord("klatring, golf og svømming"), "Klettern, Golf und Schwimmen", "klättring, golf och simning", "climbing, golf and swimming"],
  [ord("klatring, terrengsykling, padling, fleraktivitet"), "Klettern, Mountainbiken, Paddeln, Multiaktiv", "klättring, mountainbike, paddling, multiaktivitet", "climbing, mountain biking, paddling, multi-activity"],
  [ord("skotsk tradisjonsmusikk"), "schottische Volksmusik", "skotsk folkmusik", "Scottish traditional music"],
  [ord("tradisjonsmusikk"), "Volksmusik", "folkmusik", "traditional music"],
  [ord("internasjonalt musikkleir"), "internationales Musikcamp", "internationellt musikläger", "international music camp"],
  [ord("påskeleir i musikk"), "Osterferien-Musikcamp", "påskläger i musik", "Easter music camp"],
  [ord("sommaren"), "Sommer", "sommaren", "summer"],
  [ord("påske"), "Ostern", "påsk", "Easter"],
  [ord("påsken"), "Ostern", "påsken", "Easter"],
  [ord("sommer"), "Sommer", "sommar", "summer"],
  [ord("høst"), "Herbst", "höst", "autumn"],
  [ord("vinterferie"), "Winterferien", "sportlov", "winter break"],
  [ord("uker"), "Wochen", "veckor", "weeks"],
  [ord("uke"), "Woche", "vecka", "week"],
  [ord("år"), "Jahre", "år", "years"],
  [ord("dager"), "Tage", "dagar", "days"],
  [ord("netter"), "Nächte", "nätter", "nights"],
  [ord("overnatting"), "Übernachtung", "övernattning", "overnight stay"],
  [ord("vertsfamilie"), "Gastfamilie", "värdfamilj", "host family"],
  [ord("internat"), "Internat", "internat", "boarding"],
  [ord("dagleir"), "Tagescamp", "dagläger", "day camp"],
  [ord("halvtermin"), "Halbjahresferien", "halvtermin", "half term"],
  [ord("født"), "geboren", "född", "born"],
  [ord("fra"), "ab", "från", "from"],
  [ord("uten"), "ohne", "utan", "without"],
  [ord("med"), "mit", "med", "with"],
  [ord("for"), "für", "för", "for"],
  [ord("og"), "und", "och", "and"],
  [ord("eller"), "oder", "eller", "or"],
  [ord("bare"), "nur", "bara", "only"],
  [ord("klasse"), "Klasse", "klass", "class"],
  [ord("tenåringer"), "Teenager", "tonåringar", "teenagers"],
  [ord("engelsk"), "Englisch", "engelska", "English"],
  [ord("ridning"), "Reiten", "ridning", "horse riding"],
  [ord("seiling"), "Segeln", "segling", "sailing"],
  [ord("seilskole"), "Segelschule", "seglarskola", "sailing school"],
  [ord("målvakter"), "Torhüter", "målvakter", "goalkeepers"],
  [ord("utespillere"), "Feldspieler", "utespelare", "outfield players"],
  [ord("eksamensrepetisjon"), "Prüfungsvorbereitung", "examensrepetition", "exam revision"],
  [ord("jentespesial"), "Mädchen-Spezial", "tjejspecial", "girls only"],
  [ord("kreativuke"), "Kreativwoche", "kreativ vecka", "creative week"],
  [ord("finansskole"), "Finanzschule", "ekonomiskola", "finance school"],
  [ord("hockeyskole"), "Hockeyschule", "hockeyskola", "hockey school"],
  [ord("musikkleir"), "Musikcamp", "musikläger", "music camp"],
  [ord("musikk"), "Musik", "musik", "music"],
  [ord("kunst"), "Kunst", "konst", "art"],
  [ord("søndag"), "Sonntag", "söndag", "Sunday"],
  [ord("fredag"), "Freitag", "fredag", "Friday"],
  [ord("onsdag"), "Mittwoch", "onsdag", "Wednesday"],
  [ord("torsdag"), "Donnerstag", "torsdag", "Thursday"],
  [ord("august"), "August", "augusti", "August"],
  [ord("juli"), "Juli", "juli", "July"],
  [ord("september"), "September", "september", "September"],
  [ord("vår"), "Frühjahr", "vår", "spring"],
  [ord("firedagers-camper"), "viertägige Camps", "fyradagarsläger", "four-day camps"],
  [ord("høstferien"), "Herbstferien", "höstlovet", "autumn break"],
  [ord("høstferie"), "Herbstferien", "höstlov", "autumn break"],
  [ord("overnattingscamp"), "Übernachtungscamp", "övernattningsläger", "overnight camp"],
  [ord("arkeologileir"), "Archäologiecamp", "arkeologiläger", "archaeology camp"],
  [ord("påskeleir"), "Ostercamp", "påskläger", "Easter camp"],
  [ord("påskekurs"), "Osterkurs", "påskkurs", "Easter course"],
  [ord("idrettsleir"), "Sportcamp", "idrottsläger", "sports camp"],
  [ord("seilleir"), "Segelcamp", "seglarläger", "sailing camp"],
  [ord("sommerleir"), "Sommercamp", "sommarläger", "summer camp"],
  [ord("basketballleir"), "Basketballcamp", "basketläger", "basketball camp"],
  [ord("hockeyleir"), "Hockeycamp", "hockeyläger", "hockey camp"],
  [ord("eliteleir"), "Elitecamp", "elitläger", "elite camp"],
  [ord("sommerkurs"), "Sommerkurs", "sommarkurs", "summer course"],
  [ord("internasjonal sommerskole"), "internationale Sommerschule", "internationell sommarskola", "international summer school"],
  [ord("aktiviteter"), "Aktivitäten", "aktiviteter", "activities"],
  [ord("februar"), "Februar", "februari", "February"],
  [ord("leir"), "Camp", "läger", "camp"],
  [ord("på"), "auf", "på", "on"],
  [ord("i"), "in", "i", "in"],
  [ord("påskespesial"), "Oster-Spezial", "påskspecial", "Easter special"],
  [ord("håndball"), "Handball", "handboll", "handball"],
  [ord("gymnastikk"), "Gymnastik", "gymnastik", "gymnastics"],
  [ord("periode"), "Periode", "period", "period"],
  [ord("sportuke"), "Sportwoche", "sportvecka", "sports week"],
];

function medStorForbokstav(original, oversatt) {
  if (oversatt[0] === oversatt[0].toUpperCase() && oversatt[0] !== oversatt[0].toLowerCase()) return oversatt;
  if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
    return oversatt[0].toUpperCase() + oversatt.slice(1);
  }
  return oversatt[0].toLowerCase() + oversatt.slice(1);
}

/** maal er sidens språk: "de-DE", "de-AT", "sv-SE", "en-GB" eller "en-IE". */
export function oversettNavnetillegg(tittel, maal) {
  const spraak = String(maal || "").slice(0, 2);
  const kol = spraak === "de" ? 1 : spraak === "sv" ? 2 : spraak === "en" ? 3 : 0;
  if (!kol || !tittel) return tittel;
  let ut = String(tittel);
  for (const regel of REGLER) {
    ut = ut.replace(regel[0], (treff) => medStorForbokstav(treff, regel[kol]));
  }
  return ut;
}
