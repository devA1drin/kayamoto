import type { Question } from "../types";

const S = "verbal-fil" as const;

const PASSAGE_BAYANIHAN = `Sa maraming barangay, buhay pa ang diwa ng bayanihan. Kapag may pamilyang lilipat ng bahay, nagtutulungan ang mga kapitbahay sa pagbubuhat at paglilinis nang walang hinihinging bayad. Sa panahon ng bagyo, ang mga kabataan ang nag-iikot upang alamin kung sino ang nangangailangan ng tulong. Ayon sa ilang nakatatanda, mas mabilis bumangon ang pamayanang sanay magtulungan, sapagkat hindi na kailangang hintayin ang tulong mula sa labas bago kumilos.`;

export const verbalFilipino: Question[] = [
  {
    id: "vfi-001",
    subject: S,
    skill: "sentence-completion",
    difficulty: "easy",
    lang: "fil",
    prompt: "Piliin ang wastong salita: Tumakbo ______ mabilis ang bata papunta sa paaralan.",
    choices: ["ng", "nang", "na", "ang"],
    answer: 1,
    explanation:
      "Ginagamit ang 'nang' bilang pang-ugnay sa pandiwa at pang-abay na pamaraan (tumakbo nang mabilis). Ang 'ng' ay pantukoy sa pangngalan o tagaganap.",
  },
  {
    id: "vfi-002",
    subject: S,
    skill: "sentence-completion",
    difficulty: "easy",
    lang: "fil",
    prompt: "Piliin ang wastong salita: Bumili si Aling Rosa ______ bigas sa palengke.",
    choices: ["nang", "na", "ng", "sa"],
    answer: 2,
    explanation:
      "Ang 'ng' ang ginagamit bago ang pangngalang layon ng pandiwa (bumili ng bigas).",
  },
  {
    id: "vfi-003",
    subject: S,
    skill: "sentence-completion",
    difficulty: "medium",
    lang: "fil",
    prompt: "Piliin ang wastong salita: Ayon sa balita, siya ______ ang nanalo sa patimpalak.",
    choices: ["daw", "raw", "din", "nang"],
    answer: 1,
    explanation:
      "Ginagamit ang 'raw' (at 'rin', 'rito') kapag ang sinusundang salita ay nagtatapos sa patinig o malapatinig na w at y. Ang 'siya' ay nagtatapos sa patinig na a, kaya 'raw'.",
  },
  {
    id: "vfi-004",
    subject: S,
    skill: "sentence-completion",
    difficulty: "medium",
    lang: "fil",
    prompt:
      "Piliin ang wastong salita: Nag-aaral ng abogasya si Ana. Ang kapatid niyang si Ben ay nag-aaral ______ ng abogasya.",
    choices: ["rin", "raw", "din", "daw"],
    answer: 2,
    explanation:
      "Ang 'nag-aaral' ay nagtatapos sa katinig na l, kaya 'din' ang wasto. 'Din' din ang angkop na kahulugan (gayundin), hindi 'daw' na nangangahulugang ayon sa iba.",
  },
  {
    id: "vfi-005",
    subject: S,
    skill: "word-meaning",
    difficulty: "medium",
    lang: "fil",
    prompt: "Ang kanyang DALISAY na hangarin ay makatulong sa kapwa. Ano ang kasingkahulugan ng DALISAY?",
    choices: ["makasarili", "wagas", "pansamantala", "malabo"],
    answer: 1,
    explanation:
      "Ang 'dalisay' ay nangangahulugang puro o walang halong iba — wagas. Ang 'makasarili' ay halos kasalungat nito sa pangungusap.",
  },
  {
    id: "vfi-006",
    subject: S,
    skill: "word-meaning",
    difficulty: "easy",
    lang: "fil",
    prompt: "Ano ang kasalungat ng salitang MARAMOT?",
    choices: ["madamot", "masungit", "mayaman", "mapagbigay"],
    answer: 3,
    explanation:
      "Ang 'maramot' ay ayaw magbahagi. Ang kasalungat nito ay 'mapagbigay'. Ang 'madamot' ay kasingkahulugan.",
  },
  {
    id: "vfi-007",
    subject: S,
    skill: "word-meaning",
    difficulty: "medium",
    lang: "fil",
    prompt: "Masipag at MASIGASIG si Lito sa kanyang trabaho. Ang MASIGASIG ay nangangahulugang:",
    choices: ["puspusan at hindi tumitigil sa pagsisikap", "mahiyain", "palaasa sa iba", "mapagmataas"],
    answer: 0,
    explanation:
      "Ang 'masigasig' ay may matinding sigla at tiyaga sa paggawa. Tugma ito sa 'masipag' sa unahan ng pangungusap.",
  },
  {
    id: "vfi-008",
    subject: S,
    skill: "word-meaning",
    difficulty: "medium",
    lang: "fil",
    prompt: "Ano ang ibig sabihin ng idyomang 'matalas ang dila'?",
    choices: ["mahusay kumanta", "magaling sa maraming wika", "mahilig magsalita nang masakit o mapanlait", "laging nagsisinungaling"],
    answer: 2,
    explanation:
      "Ang taong 'matalas ang dila' ay nakasasakit sa kanyang pananalita, gaya ng talim na nakasusugat.",
  },
  {
    id: "vfi-009",
    subject: S,
    skill: "word-meaning",
    difficulty: "easy",
    lang: "fil",
    prompt: "Ano ang ibig sabihin ng 'nagbibilang ng poste'?",
    choices: ["walang trabaho", "nagtatrabaho sa Meralco", "naglalakad nang malayo", "nag-aaral ng matematika"],
    answer: 0,
    explanation:
      "Idyoma ito para sa taong walang hanapbuhay — tila walang ibang ginagawa kundi maglakad at bilangin ang mga poste.",
  },
  {
    id: "vfi-010",
    subject: S,
    skill: "error-recognition",
    difficulty: "medium",
    lang: "fil",
    prompt:
      "Alin ang mali sa pangungusap? \"Bukas ng umaga (A) / ay pumunta (B) / kami sa Baguio (C).\" Kung walang mali, piliin ang D.",
    choices: ["(A) Bukas ng umaga", "(B) ay pumunta", "(C) kami sa Baguio", "(D) Walang mali"],
    answer: 1,
    explanation:
      "Ang 'bukas' ay tumutukoy sa hinaharap, kaya dapat nasa aspektong kontemplatibo ang pandiwa: 'pupunta'. Ang 'pumunta' ay perpektibo (tapos na).",
  },
  {
    id: "vfi-011",
    subject: S,
    skill: "error-recognition",
    difficulty: "medium",
    lang: "fil",
    prompt: "Alin sa mga sumusunod ang wastong gamit ng 'may' at 'mayroon'?",
    choices: [
      "May siyang alagang aso.",
      "Mayroon aso siya.",
      "Mayroon siyang alagang aso.",
      "May ba kayong tanong?",
    ],
    answer: 2,
    explanation:
      "Ginagamit ang 'mayroon' kapag sinusundan ng panghalip (siya) o kataga (ba, pa). Ginagamit ang 'may' kapag sinusundan ng pangngalan, pandiwa o pang-uri: 'May aso siya.'",
  },
  {
    id: "vfi-012",
    subject: S,
    skill: "error-recognition",
    difficulty: "medium",
    lang: "fil",
    prompt: "Alin ang wastong baybay ayon sa tuntunin sa paggamit ng gitling?",
    choices: ["pinagaralan", "pinag-aralan", "pinag aralan", "pina-garalan"],
    answer: 1,
    explanation:
      "Ginagamitan ng gitling kapag ang panlaping nagtatapos sa katinig (pag-) ay ikinakabit sa salitang-ugat na nagsisimula sa patinig (aral): pinag-aralan.",
  },
  {
    id: "vfi-013",
    subject: S,
    skill: "paragraph-organization",
    difficulty: "medium",
    lang: "fil",
    prompt:
      "Ayusin ang mga pangungusap upang makabuo ng talata.\nP: Dahil dito, nagpasya ang konseho na magtanim ng mga bakawan sa baybayin.\nQ: Taon-taon, lumalala ang pagguho ng lupa sa tabing-dagat ng bayan.\nR: Makalipas ang tatlong taon, kapansin-pansin na ang pagbagal ng pagguho.\nS: Pinag-aralan muna ng mga eksperto ang sanhi nito.",
    choices: ["Q-S-P-R", "S-Q-P-R", "Q-P-S-R", "P-Q-S-R"],
    answer: 0,
    explanation:
      "Q ang suliranin; S ang pag-aaral sa 'sanhi nito' (tumutukoy sa Q); P ang pasyang bunga nito ('Dahil dito'); R ang kinalabasan pagkalipas ng panahon.",
  },
  {
    id: "vfi-014",
    subject: S,
    skill: "reading-comprehension",
    difficulty: "medium",
    lang: "fil",
    passage: PASSAGE_BAYANIHAN,
    prompt: "Ano ang pangunahing ideya ng talata?",
    choices: [
      "Ang bayanihan ay nakatutulong upang mabilis bumangon ang pamayanan.",
      "Ang mga kabataan ay dapat magtrabaho tuwing may bagyo.",
      "Mahal ang paglilipat ng bahay sa barangay.",
      "Hindi na kailangan ang tulong ng pamahalaan.",
    ],
    answer: 0,
    explanation:
      "Inilalarawan ng talata ang mga halimbawa ng bayanihan at nagtatapos sa pakinabang nito: mas mabilis bumangon ang pamayanang sanay magtulungan. Labis na paglalahat ang 'Hindi na kailangan ang tulong ng pamahalaan.'",
  },
  {
    id: "vfi-015",
    subject: S,
    skill: "reading-comprehension",
    difficulty: "hard",
    lang: "fil",
    passage: PASSAGE_BAYANIHAN,
    prompt: "Batay sa talata, bakit mas mabilis bumangon ang pamayanang sanay magtulungan?",
    choices: [
      "Dahil mas marami silang pera.",
      "Dahil hindi na nila hinihintay ang tulong mula sa labas bago kumilos.",
      "Dahil wala silang bagyong nararanasan.",
      "Dahil binabayaran ang mga tumutulong.",
    ],
    answer: 1,
    explanation:
      "Tahasang sinabi sa huling pangungusap: 'hindi na kailangang hintayin ang tulong mula sa labas bago kumilos'. Salungat sa talata ang 'binabayaran ang mga tumutulong' dahil 'walang hinihinging bayad'.",
  },
  {
    id: "vfi-016",
    subject: S,
    skill: "sentence-structure",
    difficulty: "medium",
    lang: "fil",
    prompt: "Alin sa mga sumusunod ang pangungusap na TAMBALAN?",
    choices: [
      "Si Ana ay guro sa aming paaralan.",
      "Kung mag-aaral ka nang mabuti, papasa ka.",
      "Nag-aral siya nang mabuti, kaya pumasa siya sa pagsusulit.",
      "Ang batang matiyaga ay laging handa.",
    ],
    answer: 2,
    explanation:
      "Ang tambalan ay may dalawang sugnay na makapag-iisa na pinag-uugnay ng pangatnig gaya ng at, pero, o kaya. Hugnayan ang 'Kung mag-aaral ka nang mabuti, papasa ka' dahil ang 'Kung mag-aaral ka nang mabuti' ay sugnay na di makapag-iisa; payak ang dalawa pang pangungusap.",
  },
  {
    id: "vfi-017",
    subject: S,
    skill: "sentence-structure",
    difficulty: "easy",
    lang: "fil",
    prompt: "Alin ang pangungusap na nasa KARANIWANG AYOS?",
    choices: [
      "Si Inay ay nagluto ng adobo.",
      "Nagluto ng adobo si Inay.",
      "Ang adobo ay niluto ni Inay.",
      "Si Inay ay masipag magluto.",
    ],
    answer: 1,
    explanation:
      "Sa karaniwang ayos, nauuna ang panaguri bago ang paksa: 'Nagluto ng adobo (panaguri) si Inay (paksa).' Ang paggamit ng 'ay' ay palatandaan ng di-karaniwang ayos.",
  },
];
