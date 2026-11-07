import type { Lesson } from "./types";

export const cseLessons: Lesson[] = [
  {
    subject: "verbal-en",
    summary:
      "Most English items test whether you can read precisely: what a word does in its sentence, which form the grammar requires, and how ideas connect. Read the whole sentence before looking at the choices.",
    sections: [
      {
        heading: "Word meaning from context",
        paragraphs: [
          "When the word is unfamiliar, the sentence usually tells you its direction. Look for signal words: contrast (but, although, despite, however), cause (because, since, so), and restatement (that is, or, in other words).",
        ],
        points: [
          "Decide first whether the missing or capitalised word is positive or negative, then eliminate.",
          "Break long words into parts: bene- (good), mal- (bad), -cracy (rule), circum- (around), contra- (against).",
          "For antonym items, confirm the option is an opposite, not merely different (candid ↔ guarded, not candid ↔ timid).",
        ],
      },
      {
        heading: "Subject–verb agreement checklist",
        table: {
          head: ["Pattern", "Rule", "Example"],
          rows: [
            ["Each, every, either, neither, one", "Singular verb", "Each of the forms is complete."],
            ["along with, as well as, together with", "Ignore the phrase; agree with the real subject", "The head, along with her staff, was present."],
            ["either … or / neither … nor", "Agree with the nearer subject", "Neither the head nor the clerks were present."],
            ["Collective noun acting as a unit", "Usually singular", "The committee has decided."],
            ["The number of / A number of", "Singular / plural", "The number of applicants is high. A number of applicants are late."],
          ],
        },
      },
      {
        heading: "Common error-recognition traps",
        points: [
          "Pronoun case after prepositions: between you and me; for him and me.",
          "Contrary-to-fact conditions take 'were': If I were…, I would…",
          "Parallel structure in lists and paired constructions: not only … but also; either … or.",
          "Dangling modifiers: the opening phrase must describe the subject that follows the comma.",
          "Comma splices: two complete sentences joined by a comma alone.",
        ],
      },
      {
        heading: "Paragraph organization",
        paragraphs: [
          "Find the topic sentence first — it introduces a subject without referring back to anything (no 'This', 'These', 'As a result'). Then chain sentences by their links: pronouns point back, transitions (First, Then, Finally; As a result; In short) fix position.",
        ],
      },
      {
        heading: "Reading comprehension",
        points: [
          "Main idea: the statement the whole passage supports, not a single detail.",
          "Detail questions: the answer is stated — find the sentence and match it.",
          "Inference: must be supported by the text, not by outside knowledge.",
          "Reject options with absolutes (always, never, all) unless the passage uses them.",
        ],
      },
    ],
    examples: [
      {
        problem: "Neither the manager nor the encoders ___ (has/have) signed the logbook.",
        steps: [
          "Identify the construction: neither … nor.",
          "The verb agrees with the nearer subject, 'encoders', which is plural.",
        ],
        answer: "have",
      },
      {
        problem: "Find the error: 'Having finished the report, the computer was shut down by Ana.'",
        steps: [
          "Ask who 'having finished the report'. It was Ana, not the computer.",
          "The modifier dangles because the subject after the comma is 'the computer'.",
          "Fix: 'Having finished the report, Ana shut down the computer.'",
        ],
        answer: "Dangling modifier — the subject should be Ana.",
      },
    ],
    pitfalls: [
      "Choosing a choice because it 'sounds formal'. Correct grammar is often the plain option.",
      "Reading only the part around the blank — the clue is often at the other end of the sentence.",
      "Treating 'they/their' for a singular indefinite pronoun as the intended error when another part is clearly wrong; look for the definite mistake.",
    ],
  },
  {
    subject: "verbal-fil",
    summary:
      "Ang bahaging Filipino ay sumusukat sa wastong gamit ng mga salita, kaalaman sa idyoma, at pag-unawa sa binasa. Maraming tanong ang nakasalalay sa iilang tuntunin na madaling matutuhan.",
    sections: [
      {
        heading: "Ng at nang",
        table: {
          head: ["Gamit", "Halimbawa"],
          rows: [
            ["NG — bago ang pangngalan (layon o tagaganap)", "Bumili ng bigas. Kinain ng bata ang tinapay."],
            ["NANG — pang-abay na pamaraan (paano)", "Tumakbo nang mabilis."],
            ["NANG — 'noong' o 'upang' / 'para'", "Umalis siya nang umaga. Mag-aral ka nang pumasa."],
            ["NANG — pag-uulit ng pandiwa", "Kain nang kain. Sigaw nang sigaw."],
          ],
        },
      },
      {
        heading: "Din/rin, daw/raw, dito/rito",
        paragraphs: [
          "Gamitin ang anyong may R (rin, raw, rito, roon) kapag ang sinusundang salita ay nagtatapos sa patinig (a, e, i, o, u) o sa malapatinig na w at y. Gamitin ang anyong may D kapag nagtatapos sa katinig.",
        ],
        points: ["Siya raw ang nanalo. (siya → patinig)", "Umalis din sila. (umalis → katinig)", "Ikaw raw ang susunod. (ikaw → w)"],
      },
      {
        heading: "May at mayroon",
        points: [
          "MAY + pangngalan, pandiwa, pang-uri o panghalip-paari: May aso siya. May pupuntahan ako. May sakit ang bata.",
          "MAYROON + kataga o panghalip na panao: Mayroon ba kayong tanong? Mayroon siyang aso.",
          "MAYROON bilang sagot: 'May papel ka ba?' 'Mayroon.'",
        ],
      },
      {
        heading: "Aspekto ng pandiwa",
        table: {
          head: ["Aspekto", "Kahulugan", "Halimbawa (punta)"],
          rows: [
            ["Perpektibo", "Tapos na", "pumunta"],
            ["Imperpektibo", "Ginagawa o nakagawian", "pumupunta"],
            ["Kontemplatibo", "Gagawin pa lamang", "pupunta"],
          ],
        },
        paragraphs: ["Tiyaking tugma ang aspekto sa salitang pamanahon: kahapon → perpektibo; bukas → kontemplatibo."],
      },
      {
        heading: "Mga karaniwang idyoma",
        table: {
          head: ["Idyoma", "Kahulugan"],
          rows: [
            ["nagbibilang ng poste", "walang trabaho"],
            ["matalas ang dila", "masakit magsalita"],
            ["ilaw ng tahanan", "ina"],
            ["haligi ng tahanan", "ama"],
            ["butas ang bulsa", "walang pera"],
            ["kumukulo ang dugo", "galit na galit"],
            ["mababaw ang luha", "madaling umiyak"],
            ["balat-sibuyas", "maramdamin"],
          ],
        },
      },
      {
        heading: "Gitling",
        points: [
          "Panlaping nagtatapos sa katinig + salitang-ugat na nagsisimula sa patinig: mag-aral, pag-asa, pinag-usapan.",
          "Pag-uulit ng salitang-ugat: araw-araw, isa-isa, sari-sari.",
          "Tambalang salitang nananatili ang kahulugan ng bawat bahagi: bahay-kubo, kapit-bisig.",
        ],
      },
    ],
    examples: [
      {
        problem: "Piliin: 'Umalis siya ___ (ng / nang) maaga.'",
        steps: ["Ang 'maaga' ay naglalarawan kung kailan/paano umalis — pang-abay.", "Bago ang pang-abay, ginagamit ang 'nang'."],
        answer: "nang",
      },
      {
        problem: "Piliin: 'Masaya ___ (din / rin) ang kanyang kapatid.'",
        steps: ["Ang sinusundang salita ay 'masaya', nagtatapos sa patinig na a.", "Kapag patinig, R ang ginagamit."],
        answer: "rin",
      },
    ],
    pitfalls: [
      "Pagsasalin nang literal mula sa Ingles; tingnan ang buong pangungusap sa Filipino.",
      "Pagpili ng 'daw' o 'raw' batay sa tunog lamang — tingnan ang huling titik ng sinusundang salita.",
      "Pagkalito sa 'pinto' at 'pintuan': ang pinto ang isinasara, ang pintuan ang dinaraanan.",
    ],
  },
  {
    subject: "numerical",
    summary:
      "Numerical items reward accuracy with simple tools more than advanced formulas. Most problems reduce to fractions, percents, rates or a short equation. Estimate first so you can reject impossible options quickly.",
    sections: [
      {
        heading: "Order of operations",
        paragraphs: [
          "Parentheses, then exponents, then multiplication and division from left to right, then addition and subtraction from left to right. Multiplication does not come before division — they share a level.",
        ],
      },
      {
        heading: "Fractions, decimals and percents",
        table: {
          head: ["Fraction", "Decimal", "Percent"],
          rows: [
            ["1/8", "0.125", "12.5%"],
            ["1/5", "0.2", "20%"],
            ["1/4", "0.25", "25%"],
            ["1/3", "0.333…", "33⅓%"],
            ["3/8", "0.375", "37.5%"],
            ["5/8", "0.625", "62.5%"],
            ["2/3", "0.666…", "66⅔%"],
            ["3/4", "0.75", "75%"],
          ],
        },
        points: [
          "Percent change = (new − old) ÷ old × 100. Always divide by the original value.",
          "Successive discounts do not add: 20% then 10% off leaves 0.8 × 0.9 = 72%, a 28% total discount.",
          "x% of y equals y% of x — 8% of 50 is the same as 50% of 8 = 4.",
        ],
      },
      {
        heading: "Number sequences — what to test, in order",
        points: [
          "Constant difference (arithmetic): 4, 9, 14, 19 …",
          "Differences that themselves change: 2, 6, 12, 20 (differences 4, 6, 8).",
          "Constant ratio (geometric): 3, 6, 12, 24 …",
          "Squares, cubes, primes: 1, 4, 9, 16 / 1, 8, 27 / 2, 3, 5, 7, 11.",
          "Two interleaved sequences: look at odd and even positions separately.",
        ],
      },
      {
        heading: "Word-problem formulas worth memorising",
        table: {
          head: ["Type", "Relationship"],
          rows: [
            ["Distance", "distance = rate × time"],
            ["Work", "combined rate = 1/a + 1/b; time = 1 ÷ combined rate"],
            ["Simple interest", "I = P × r × t (t in years)"],
            ["Average", "sum = average × count"],
            ["Ratio a : b of total T", "one part = T ÷ (a + b)"],
            ["Consecutive integers", "n, n + 1, n + 2 (even/odd: n, n + 2, n + 4)"],
          ],
        },
      },
    ],
    examples: [
      {
        problem: "A printer does a job in 4 hours; a second printer does it in 12 hours. How long together?",
        steps: ["Rates: 1/4 + 1/12 = 3/12 + 1/12 = 4/12 = 1/3 job per hour.", "Time = 1 ÷ (1/3) = 3 hours."],
        answer: "3 hours",
      },
      {
        problem: "A price rose from ₱250 to ₱300, then fell back to ₱250. What were the percent changes?",
        steps: [
          "Rise: (300 − 250) ÷ 250 = 50/250 = 20%.",
          "Fall: (250 − 300) ÷ 300 = −50/300 ≈ −16.7%.",
          "The base changes, so the percentages differ even though the peso amount is the same.",
        ],
        answer: "+20%, then about −16.7%",
      },
      {
        problem: "Next term: 7, 10, 8, 11, 9, 12, ___",
        steps: ["Odd positions: 7, 8, 9 (+1).", "Even positions: 10, 11, 12 (+1).", "The 7th term is an odd position: 10."],
        answer: "10",
      },
    ],
    pitfalls: [
      "Averaging rates or times in work problems — add rates instead.",
      "Forgetting to convert months to years in interest, or minutes to hours in speed.",
      "Computing the answer to a different question, e.g. the discount instead of the sale price. Re-read the last line.",
    ],
  },
  {
    subject: "analytical",
    summary:
      "Analytical Ability (Professional level) asks you to see relationships: between word pairs, between premises and conclusions, and within tables. Precision matters more than speed — most wrong options are 'probably true' rather than 'must be true'.",
    sections: [
      {
        heading: "Word analogies: name the relationship",
        paragraphs: ["Turn the first pair into a sentence ('A thermometer measures temperature'), then test each option in the same sentence."],
        table: {
          head: ["Relationship", "Example"],
          rows: [
            ["Tool : function", "scissors : cut"],
            ["Instrument : what it measures", "barometer : pressure"],
            ["Part : whole", "page : book"],
            ["Worker : product", "author : novel"],
            ["Cause : effect", "drought : famine"],
            ["Degree (mild : extreme)", "warm : scorching"],
            ["Synonym / antonym", "candid : frank / candid : guarded"],
          ],
        },
      },
      {
        heading: "Conditional logic",
        table: {
          head: ["Given 'If P then Q' and …", "Valid?", "Conclusion"],
          rows: [
            ["P is true", "Valid (modus ponens)", "Q is true"],
            ["Q is false", "Valid (modus tollens)", "P is false"],
            ["Q is true", "Invalid (affirming the consequent)", "Nothing about P"],
            ["P is false", "Invalid (denying the antecedent)", "Nothing about Q"],
          ],
        },
      },
      {
        heading: "Syllogisms with 'all' and 'some'",
        points: [
          "Draw circles. 'All A are B' puts circle A inside B.",
          "'Some B are C' gives an overlap, but it may lie outside A.",
          "A conclusion must hold in every possible drawing; if one drawing breaks it, it does not follow.",
        ],
      },
      {
        heading: "Assumptions and conclusions",
        points: [
          "An assumption is an unstated premise the argument needs. Test it by negating: if the argument collapses, it was assumed.",
          "A valid conclusion follows only from the statements given, without outside facts.",
          "A weakener offers another explanation or breaks the link between evidence and claim.",
        ],
      },
      {
        heading: "Data interpretation",
        points: [
          "Read the title, units and time period before the numbers.",
          "Percent of total = part ÷ total; percent change = change ÷ earlier value.",
          "Round only at the end, and compare options to your estimate.",
        ],
      },
    ],
    examples: [
      {
        problem: "All supervisors are permanent employees. No permanent employee is a contractual worker. Conclusion: No supervisor is a contractual worker.",
        steps: [
          "Supervisors sit entirely inside permanent employees.",
          "Permanent employees and contractual workers do not overlap.",
          "So supervisors cannot overlap with contractual workers either.",
        ],
        answer: "Valid — the conclusion follows.",
      },
      {
        problem: "If a code shifts each letter two places forward, how is FILE coded?",
        steps: ["F→H, I→K, L→N, E→G."],
        answer: "HKNG",
      },
    ],
    pitfalls: [
      "Picking a conclusion that is likely in real life but not forced by the premises.",
      "Reversing the analogy pair (book : page instead of page : book).",
      "Using the later value as the base for a percent change.",
    ],
  },
  {
    subject: "clerical",
    summary:
      "Clerical Ability (Subprofessional level) covers filing and spelling. Filing questions are logic with rules: once you apply one convention consistently, the order is unambiguous. Spelling questions favour commonly misspelled office words.",
    sections: [
      {
        heading: "Alphabetic filing rules used in this reviewer",
        paragraphs: [
          "Agencies follow their own records-management manuals, so treat these as a standard convention rather than a CSC rule. Questions here state any rule that changes the answer.",
        ],
        points: [
          "Index personal names surname first, then given name, then middle name or initial.",
          "File letter by letter; ignore spaces, hyphens, apostrophes and periods (Dela Cruz → DELACRUZ, Reyes-Lim → REYESLIM).",
          "Nothing comes before something: Santos, M. before Santos, Maria; Reyes before Reyesa.",
          "File Mc and Mac exactly as spelled.",
          "For business names, disregard 'The' and place it at the end: Golden Harvest Bakery (The).",
        ],
      },
      {
        heading: "Numeric and chronological filing",
        points: [
          "Straight numeric: compare digit by digit from the left after aligning lengths.",
          "Terminal-digit: the LAST group of digits decides the drawer; it spreads new files evenly.",
          "Chronological: compare year, then month, then day. Watch the date format (mm/dd/yyyy vs dd/mm/yyyy).",
        ],
      },
      {
        heading: "Spelling patterns",
        table: {
          head: ["Pattern", "Words"],
          rows: [
            ["Double consonants", "accommodate, committee, embarrass, occurrence, questionnaire, recommend"],
            ["ie / ei", "receive, receipt, achieve, believe, seize (exception)"],
            ["-ance / -ence", "maintenance, attendance, occurrence, existence, independence"],
            ["Silent or easily dropped letters", "government, February, environment, privilege"],
            ["-able / -ible", "acceptable, available; accessible, eligible, responsible"],
          ],
        },
      },
    ],
    examples: [
      {
        problem: "Arrange: De Guzman, Paolo · Deguzman, Ana · De Leon, Rica",
        steps: [
          "Ignore spaces: DEGUZMAN (Paolo), DEGUZMAN (Ana), DELEON.",
          "The two DEGUZMAN surnames tie, so compare given names: Ana before Paolo.",
          "DEG… comes before DEL….",
        ],
        answer: "Deguzman, Ana · De Guzman, Paolo · De Leon, Rica",
      },
    ],
    pitfalls: [
      "Switching conventions mid-question (counting spaces for one name and not another).",
      "Misreading dates when the format is not stated — check the item.",
      "Picking the 'most common-looking' spelling. Check each letter group against the word's root.",
    ],
  },
  {
    subject: "general-info",
    summary:
      "General Information covers the 1987 Constitution, RA 6713, peace and human rights, and environmental protection. Memorise a short set of anchor numbers and laws, and understand the reasoning behind the rules for public servants.",
    sections: [
      {
        heading: "1987 Constitution — anchor facts",
        table: {
          head: ["Topic", "Rule", "Where"],
          rows: [
            ["President", "6-year term, no re-election; at least 40 years old", "Art. VII, Secs. 2 & 4"],
            ["Vice-President", "6-year term; max two consecutive terms", "Art. VII, Sec. 4"],
            ["Senators", "24 members; 6-year term; max two consecutive terms; at least 35", "Art. VI, Secs. 2–4"],
            ["House members", "3-year term; max three consecutive terms; at least 25", "Art. VI, Secs. 6–7"],
            ["Supreme Court", "Chief Justice + 14 Associate Justices", "Art. VIII, Sec. 4"],
            ["Martial law", "Not exceeding 60 days unless extended by Congress", "Art. VII, Sec. 18"],
            ["Impeachment", "House initiates; Senate tries", "Art. XI, Sec. 3"],
            ["Constitutional Commissions", "CSC, COMELEC, COA", "Art. IX"],
            ["Bill of Rights", "Article III", "Art. III"],
          ],
        },
      },
      {
        heading: "RA 6713 — Code of Conduct and Ethical Standards",
        points: [
          "Eight norms of conduct (Sec. 4): commitment to public interest; professionalism; justness and sincerity; political neutrality; responsiveness to the public; nationalism and patriotism; commitment to democracy; simple living.",
          "Act on letters and requests within 15 working days from receipt (Sec. 5).",
          "SALN: within 30 days after assuming office, on or before April 30 every year, and within 30 days after leaving the service (Sec. 8).",
          "Prohibited: accepting gifts or anything of monetary value in connection with official duties; using confidential information for private gain; outside employment that conflicts with official functions (Sec. 7).",
        ],
      },
      {
        heading: "Peace and human rights",
        points: [
          "Universal Declaration of Human Rights: adopted 10 December 1948 (Human Rights Day).",
          "Human rights are universal, inalienable, indivisible and interdependent.",
          "Commission on Human Rights: Art. XIII, Secs. 17–19; investigates violations of civil and political rights.",
          "RA 9745 — Anti-Torture Act (2009). RA 11054 — Bangsamoro Organic Law (2018).",
        ],
      },
      {
        heading: "Environment laws to know",
        table: {
          head: ["Law", "Title"],
          rows: [
            ["RA 8749", "Philippine Clean Air Act of 1999"],
            ["RA 9003", "Ecological Solid Waste Management Act of 2000"],
            ["RA 9275", "Philippine Clean Water Act of 2004"],
            ["RA 9729", "Climate Change Act of 2009"],
            ["RA 10121", "Philippine Disaster Risk Reduction and Management Act of 2010"],
          ],
        },
        paragraphs: [
          "Art. II, Sec. 16 recognises the right to a balanced and healthful ecology. The writ of kalikasan (Rules of Procedure for Environmental Cases, 2010) covers damage affecting two or more cities or provinces.",
        ],
      },
    ],
    examples: [
      {
        problem: "A citizen's request letter reached your office on a Monday. By when must you act on it under RA 6713?",
        steps: ["Sec. 5(a) sets 15 working days from receipt.", "Count working days only — weekends and holidays are excluded."],
        answer: "Within 15 working days of receipt",
      },
    ],
    pitfalls: [
      "Confusing the Commission on Human Rights with the Article IX Constitutional Commissions.",
      "Mixing up the term limits: Senators two consecutive terms, House members three.",
      "Memorising RA numbers without titles; questions usually give one and ask for the other.",
    ],
  },
];
