/* Was Einstein sagt. Feste Regeln, keine KI.
   Grenze: nie über Gewicht, Figur oder „zu viel gegessen“ scherzen, nie tadeln. An Tagen über dem Ziel ist er besonders nett.
   Und er will immer etwas abhaben. */
import { plain } from './util.js';

const FOODS = [
  [/wurst|wuerst|wiener|salami|schinken|speck|leberkas|aufschnitt/, ['Würstchen? Und wo ist meins?', 'Ich habe nur kurz daran gerochen. Wirklich.', 'Ein Zipfel fällt bestimmt runter. Ich warte.']],
  [/lachs|thunfisch|fisch|forelle|garnele|hering|kabeljau|sushi|makrele/, ['Fisch! Endlich denkt hier jemand mit.', 'Ich rieche Fisch. Ich bin gleich bei dir.', 'Fisch teilt man mit dem Kater. Das ist Gesetz.']],
  [/haehnchen|hahnchen|huhn|pute|chicken|hack|rind|steak|schwein|frikadelle|gulasch|schnitzel|doner|burger/, ['Das Beste kommt sicher in meinen Napf, oder?', 'Fleisch? Ich setz mich schon mal neben deinen Teller.', 'Ich passe auf dein Essen auf. Ganz aus der Nähe.']],
  [/kase|gouda|mozzarella|feta|camembert|parmesan/, ['Käse! Ein Krümel reicht mir. Oder drei.', 'Die Maus und ich sind uns bei Käse einig.']],
  [/milch|joghurt|quark|skyr|sahne|pudding|kakao/, ['Den Deckel lecke ich gern sauber.', 'Weiß und cremig. Genau wie ich.']],
  [/gurke/, ['Eine GURKE? Hinter mir? Wo?!']],
  [/kaffee|espresso|cappuccino|latte/, ['Kaffee schmeckt nicht. Tasse vom Tisch schieben macht aber Spaß.', 'Du brauchst Kaffee, ich brauche 16 Stunden Schlaf.']],
  [/schokolade|keks|kuchen|eis\b|torte|praline|gummi|nutella|nougat|waffel/, ['Mmh. Wer genießt, schnurrt.', 'Das Papier knistert so schön. Darf ich das haben?']],
  [/brot|broetchen|brotchen|toast|semmel|brezel/, ['Ich sitze auch manchmal da wie ein Brot.', 'Brot ist gut. Mit Thunfisch wäre es perfekt.']],
  [/ei\b|eier|omelett|ruhrei/, ['Ein Ei! Darf ich es vom Tisch rollen?']],
  [/nudel|spaghetti|pasta|penne/, ['Lange Nudeln sind Schnüre, die man essen kann. Genial.']],
  [/salat|apfel|banane|birne|beere|tomate|karotte|mohre|brokkoli|spinat|gemuse|orange|traube/, ['Grünzeug? Ich nehme lieber deine Zimmerpflanze.', 'Das rollt! Darf ich damit spielen?', 'Schön bunt. Ich sehe leider kaum Rot, aber ich glaube dir.']],
  [/reis|kartoffel|pommes|pizza/, ['Ist das warm? Dann leg ich mich daneben.', 'Riecht gut. Ich probiere, du wartest.']],
];
const ANY = ['Notiert. Und was gibt es für mich?', 'Ich habe es genau gesehen: Da war nichts für mich dabei.', 'Steht im Buch. Mein Napf übrigens auch: leer.', 'Guten Appetit! Ich schaue dir solange beim Kauen zu.'];
const REACHED = ['Napf voll, Tag gerettet! Pfote drauf!', 'Ziel erreicht! Ich schnurre so laut ich kann.', 'Geschafft! Darauf ein Nickerchen.'];
const OVER = ['Ein guter Tag mit gutem Essen. Morgen steht ein frischer Napf da.', 'Manche Tage schmecken einfach. Alles in Ordnung.', 'Ich hab dich lieb, egal was im Buch steht. Morgen geht es ganz normal weiter.'];
const EMPTY = { fruh: ['Guten Morgen! Mein Napf ist leer. Deiner auch?', 'Ich bin seit fünf Uhr wach. Frühstück?'], mittag: ['Zeit für etwas Leckeres. Ich komme mit in die Küche.', 'Noch nichts im Napf. Iss etwas Gutes!'], abend: ['Noch nichts eingetragen. Vergessen? Passiert mir auch ständig.', 'Was gab es heute? Ich habe nichts gesehen, ich habe geschlafen.'] };
const GOING = ['Der Napf füllt sich. Sehr beruhigend.', 'Ich zähle mit. Bis drei kann ich.', 'Läuft bei dir. Ich liege.'];

/** Dieselbe Auswahl bei derselben Zahl, damit der Text beim Neuzeichnen nicht springt. */
const pick = (list, seed) => list[Math.abs(seed) % list.length];
export const seedOf = (text) => [...String(text)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

/** Kommentar zu dem, was gerade eingetragen wurde. */
export function quip(name, seed = 0) {
  const text = plain(name);
  return pick(FOODS.find(([re]) => re.test(text))?.[1] || ANY, seed);
}
/** Ab hier gilt der Tag als geschafft, bis hier als im Rahmen. */
const DONE = 0.9; const ROOM = 1.05;
export const stage = (eaten, goal) => (!eaten ? 'leer' : eaten < goal * DONE ? 'unterwegs' : eaten <= goal * ROOM ? 'geschafft' : 'darueber');
/** Satz zum Stand des Tages. @param {{ eaten: number, goal: number, hour: number, seed: number, now: boolean }} o  now: Ist es heute? */
export function dayLine({ eaten, goal, hour, seed, now }) {
  const at = stage(eaten, goal);
  if (at === 'geschafft') return pick(REACHED, seed);
  if (at === 'darueber') return pick(OVER, seed);
  if (at === 'unterwegs') return now ? pick(GOING, seed) : 'So war dieser Tag. Ich habe ihn verschlafen.';
  if (!now) return 'Hier steht nichts. Vielleicht habe ich auf dem Buch gelegen.';
  return pick(EMPTY[hour < 11 ? 'fruh' : hour < 17 ? 'mittag' : 'abend'], seed);
}
export const CODE_LINES = ['Ich schnüffle mal am Barcode …', 'Moment, ich lese die Streifen. Bin selbst getigert im Herzen.'];

/* ---------- Begrüßung ---------- */
/** Kleine Zeile und große Zeile der Sprechblase. @param {{ eaten: number, goal: number, hour: number, seed: number }} o  goal 0: noch kein Ziel */
export function helloLine({ eaten, goal, hour, seed }) {
  if (!goal) return ['Erst dein Ziel,', 'dann mein Napf!'];
  const at = stage(eaten, goal);
  if (at === 'geschafft') return pick([['Napf voll!', 'Pfote drauf!'], ['Ziel erreicht.', 'Ich schnurre!']], seed);
  if (at === 'darueber') return pick([['Schön, dass', 'du da bist!'], ['Komm her,', 'ich schnurre!']], seed);
  if (at === 'unterwegs') return pick([['Da passt noch', 'was Leckeres rein!'], ['Was gibt es', 'als Nächstes?'], ['Du isst,', 'ich koste vor!']], seed);
  if (hour < 5) return ['Nachtschicht?', 'Ich komme mit!'];
  if (hour < 11) return pick([['Der Napf ist leer.', 'Frühstück?'], ['Guten Morgen!', 'Was gibt es?']], seed);
  if (hour < 17) return pick([['Mein Magen knurrt.', 'Deiner auch?'], ['Was gibt es', 'zu Mittag?']], seed);
  return pick([['Was gab es heute', 'Leckeres?'], ['Erzähl mal:', 'Was gab es?']], seed);
}
/** Wer den Knopf nur antippt statt zu halten. */
export const TEASE = [['Zum Öffnen', 'festhalten!'], ['Huch,', 'daneben!'], ['Hast du da', 'ein Leckerli?'], ['Riecht nach', 'Thunfisch!'], ['Zum Öffnen', 'festhalten!'], ['Erst die Pfote,', 'dann das Futter!'], ['Ich war nicht', 'an der Wurst!'], ['Na gut,', 'noch eins!']];
