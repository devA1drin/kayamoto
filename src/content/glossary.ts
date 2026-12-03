/**
 * Taglish study glossary. English definitions are general textbook meanings (not exam rules);
 * the Filipino gloss is the common school term or a plain Filipino explanation.
 * `match` lists the exact word forms linked inside lesson text (case-insensitive, whole words).
 */
import type { SubjectId } from "./types";

export interface GlossaryTerm { id: string; term: string; match: string[]; en: string; fil: string; area: "verbal" | "numerical" | "analytical" | "general" | "ict" }

export const glossary: GlossaryTerm[] = [
  { id: "synonym", term: "Synonym", match: ["synonym", "synonyms"], area: "verbal", en: "A word with the same or nearly the same meaning as another word (big / large).", fil: "Kasingkahulugan — salitang pareho o halos pareho ang kahulugan." },
  { id: "antonym", term: "Antonym", match: ["antonym", "antonyms"], area: "verbal", en: "A word with the opposite meaning (hot / cold).", fil: "Kasalungat — salitang kabaligtaran ang kahulugan." },
  { id: "analogy", term: "Analogy", match: ["analogy", "analogies"], area: "verbal", en: "A comparison showing that two pairs of words share the same relationship (bird : nest :: bee : hive).", fil: "Paghahambing — magkatulad na ugnayan ng dalawang pares ng salita." },
  { id: "idiom", term: "Idiom", match: ["idiom", "idioms", "idiomatic expression", "idiomatic expressions"], area: "verbal", en: "A fixed phrase whose meaning is not the literal meaning of its words (\"break the ice\").", fil: "Idyoma o sawikain — pahayag na may di-literal na kahulugan." },
  { id: "spelling", term: "Spelling", match: ["spelling"], area: "verbal", en: "Writing a word with the correct letters in the correct order.", fil: "Pagbaybay — wastong pagkakasunod ng mga titik ng salita." },
  { id: "grammar", term: "Grammar", match: ["grammar"], area: "verbal", en: "The rules for forming words and sentences correctly.", fil: "Balarila — mga tuntunin sa wastong pagbuo ng pangungusap." },
  { id: "noun", term: "Pangngalan (noun)", match: ["pangngalan"], area: "verbal", en: "Noun: a word that names a person, place, thing, idea or event.", fil: "Pangngalan — salitang nagpapangalan sa tao, bagay, lugar, ideya o pangyayari." },
  { id: "verb", term: "Pandiwa (verb)", match: ["pandiwa"], area: "verbal", en: "Verb: a word that shows action or a state of being.", fil: "Pandiwa — salitang nagsasaad ng kilos o galaw." },
  { id: "inference", term: "Inference", match: ["inference", "inferences"], area: "verbal", en: "A conclusion reached from clues in the text rather than from words stated directly.", fil: "Hinuha — konklusyong nabuo mula sa mga pahiwatig, hindi tahasang sinabi." },
  { id: "premise", term: "Premise", match: ["premise", "premises"], area: "analytical", en: "A statement accepted as true and used as a basis for reasoning.", fil: "Premisa — pahayag na tinatanggap na totoo at pinagbabatayan ng pangangatwiran." },
  { id: "conclusion", term: "Conclusion", match: ["conclusion", "conclusions"], area: "analytical", en: "The statement that follows from the premises in an argument.", fil: "Konklusyon — ang kinalalabasan o pasya mula sa mga premisa." },
  { id: "percent", term: "Percent", match: ["percent", "percentage", "percentages"], area: "numerical", en: "A part per hundred: 25% = 25/100 = 0.25.", fil: "Bahagdan o porsiyento — bahagi sa bawat isandaan." },
  { id: "ratio", term: "Ratio", match: ["ratio", "ratios"], area: "numerical", en: "A comparison of two quantities by division, written a : b or a/b.", fil: "Ratio o proporsiyon — paghahambing ng dalawang dami sa pamamagitan ng paghahati." },
  { id: "fraction", term: "Fraction", match: ["fraction", "fractions"], area: "numerical", en: "A number written as numerator over denominator, showing part of a whole (3/4).", fil: "Praksiyon o hatimbilang — bahagi ng kabuuan (numerator/denominator)." },
  { id: "decimal", term: "Decimal", match: ["decimal", "decimals"], area: "numerical", en: "A number written in base 10 with a decimal point (0.75). Also: base-10 notation.", fil: "Desimal — bilang na may tuldok-desimal; sistemang base 10." },
  { id: "average", term: "Average (mean)", match: ["average", "averages"], area: "numerical", en: "The sum of the values divided by how many values there are.", fil: "Karaniwan o promedyo — kabuuan na hinati sa dami ng bilang." },
  { id: "interest", term: "Simple interest", match: ["simple interest"], area: "numerical", en: "Interest computed on the principal only: I = P × r × t.", fil: "Payak na interes o tubo — I = P × r × t, sa puhunan lamang kinukuwenta." },
  { id: "discount", term: "Discount", match: ["discount", "discounts"], area: "numerical", en: "An amount taken off the original price, often stated as a percent of it.", fil: "Diskuwento o bawas-presyo — halagang ibinabawas sa orihinal na presyo." },
  { id: "constitution", term: "Constitution", match: ["Constitution"], area: "general", en: "The fundamental law of the state; in the Philippines, the 1987 Constitution.", fil: "Saligang Batas — pinakamataas na batas ng bansa (Konstitusyon ng 1987)." },
  { id: "bill-of-rights", term: "Bill of Rights", match: ["Bill of Rights"], area: "general", en: "Article III of the 1987 Constitution, listing rights protected from government abuse.", fil: "Katipunan ng mga Karapatan — Artikulo III ng Saligang Batas ng 1987." },
  { id: "binary", term: "Binary", match: ["binary"], area: "ict", en: "Base-2 number system using only the digits 0 and 1.", fil: "Binary — sistemang base 2 na gumagamit lamang ng 0 at 1." },
  { id: "hexadecimal", term: "Hexadecimal", match: ["hexadecimal"], area: "ict", en: "Base-16 number system using digits 0–9 and letters A–F.", fil: "Heksadesimal — sistemang base 16 (0–9 at A–F)." },
  { id: "algorithm", term: "Algorithm", match: ["algorithm", "algorithms"], area: "ict", en: "A finite, ordered set of steps that solves a problem.", fil: "Algoritmo — sunud-sunod at may hangganang hakbang para lutasin ang problema." },
  { id: "variable", term: "Variable", match: ["variable", "variables"], area: "ict", en: "A named storage location whose value can change while a program runs.", fil: "Baryabol — pinangalanang lalagyan ng halagang maaaring magbago." },
  { id: "array", term: "Array", match: ["array", "arrays"], area: "ict", en: "A collection of elements of the same type stored in order and accessed by index.", fil: "Array o hanay — magkakasunod na elemento na tinutukoy gamit ang index." },
  { id: "loop", term: "Loop", match: ["loop", "loops"], area: "ict", en: "A control structure that repeats a block of code while a condition holds.", fil: "Loop o pag-ulit — bahagi ng code na inuulit habang totoo ang kondisyon." },
  { id: "stack", term: "Stack", match: ["stack"], area: "ict", en: "A last-in, first-out (LIFO) data structure: push adds to the top, pop removes from the top.", fil: "Stack — huling pumasok, unang lalabas (LIFO)." },
  { id: "queue", term: "Queue", match: ["queue"], area: "ict", en: "A first-in, first-out (FIFO) data structure: enqueue at the back, dequeue from the front.", fil: "Queue o pila — unang pumasok, unang lalabas (FIFO)." },
  { id: "class", term: "Class", match: ["class"], area: "ict", en: "In object-oriented programming, a blueprint that defines an object's fields and methods.", fil: "Class — balangkas o plano ng isang object sa OOP." },
  { id: "encapsulation", term: "Encapsulation", match: ["encapsulation"], area: "ict", en: "Keeping an object's data private and exposing it only through its methods.", fil: "Encapsulation — pagtatago ng datos ng object at paggamit nito sa mga method lamang." },
  { id: "inheritance", term: "Inheritance", match: ["inheritance"], area: "ict", en: "A class acquiring the fields and methods of a parent (super) class.", fil: "Inheritance o pagmamana — pagkuha ng class sa katangian ng parent class." },
  { id: "polymorphism", term: "Polymorphism", match: ["polymorphism"], area: "ict", en: "One interface or method name behaving differently depending on the object's actual type.", fil: "Polymorphism — iisang method na iba-iba ang kilos ayon sa uri ng object." },
  { id: "database", term: "Database", match: ["database", "databases"], area: "ict", en: "An organized collection of related data, usually managed by a DBMS.", fil: "Database — organisadong imbakan ng magkakaugnay na datos." },
  { id: "primary-key", term: "Primary key", match: ["primary key", "primary keys"], area: "ict", en: "A column (or columns) whose value uniquely identifies each row in a table.", fil: "Primary key — natatanging pagkakakilanlan ng bawat row sa table." },
  { id: "foreign-key", term: "Foreign key", match: ["foreign key", "foreign keys"], area: "ict", en: "A column that refers to the primary key of another table, linking the two.", fil: "Foreign key — column na tumutukoy sa primary key ng ibang table." },
  { id: "sql", term: "SQL", match: ["SQL"], area: "ict", en: "Structured Query Language, used to define, query and change relational databases.", fil: "SQL — wikang ginagamit sa pagtatanong at pagbabago ng relational database." },
  { id: "normalization", term: "Normalization", match: ["normalization"], area: "ict", en: "Organizing tables to reduce duplicate data and update anomalies (1NF, 2NF, 3NF).", fil: "Normalization — pag-aayos ng mga table para mabawasan ang pag-uulit ng datos." },
  { id: "sdlc", term: "SDLC", match: ["SDLC"], area: "ict", en: "Software Development Life Cycle: the phases of planning, building, testing, deploying and maintaining software.", fil: "SDLC — mga yugto ng pagbuo ng software mula pagpaplano hanggang pagpapanatili." },
  { id: "subnet", term: "Subnet", match: ["subnet", "subnets"], area: "ict", en: "A smaller network carved out of a larger IP network using a subnet mask.", fil: "Subnet — mas maliit na bahagi ng isang IP network." },
  { id: "encryption", term: "Encryption", match: ["encryption"], area: "ict", en: "Converting data into a coded form so only someone with the key can read it.", fil: "Encryption — pag-e-encode ng datos para mabasa lamang ng may susi." },
];

export const glossaryById = new Map(glossary.map((g) => [g.id, g]));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const forms = glossary.flatMap((g) => g.match.map((m) => ({ form: m, id: g.id, exactCase: m === m.toUpperCase() || /^[A-Z]/.test(m) && g.area === "general" })))
  .sort((a, b) => b.form.length - a.form.length);
const pattern = new RegExp(`(?<![\\w-])(${forms.map((f) => escape(f.form)).join("|")})(?![\\w-])`, "gi");

export type GlossaryPiece = string | { text: string; id: string };

/** Split text so the first unseen occurrence of each glossary term becomes a term piece. */
export function glossarySplit(text: string, used: Set<string>, areas?: GlossaryTerm["area"][]): GlossaryPiece[] {
  const out: GlossaryPiece[] = []; let last = 0;
  for (const m of text.matchAll(pattern)) {
    const f = forms.find((x) => x.exactCase ? x.form === m[0] : x.form.toLowerCase() === m[0].toLowerCase());
    if (!f || used.has(f.id)) continue;
    if (areas && !areas.includes(glossaryById.get(f.id)!.area)) continue;
    used.add(f.id);
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push({ text: m[0], id: f.id });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Which glossary areas are linked inside each subject's lesson. */
export function glossaryAreasFor(subject: SubjectId): GlossaryTerm["area"][] {
  if (subject === "verbal-en" || subject === "verbal-fil") return ["verbal"];
  if (subject === "numerical") return ["numerical"];
  if (subject === "analytical") return ["analytical", "verbal"];
  if (subject === "clerical") return ["verbal"];
  if (subject === "general-info") return ["general"];
  return ["ict"];
}
