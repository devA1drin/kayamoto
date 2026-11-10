"use client";
import { useLanguage } from "./LanguageProvider";
const explanations:Record<string,string>={
"Use the LCD 12: 3/4 = 9/12 and 2/3 = 8/12. 9/12 + 8/12 = 17/12 = 1 5/12.":"Gamitin ang LCD na 12: 3/4 = 9/12 at 2/3 = 8/12. Kaya 9/12 + 8/12 = 17/12 = 1 5/12.",
"25 × 4 = 100. There are 2 + 1 = 3 decimal places in the factors, so 0.100 = 0.1.":"25 × 4 = 100. May 2 + 1 = 3 puwesto ng desimal sa mga salik, kaya 0.100 = 0.1.",
"10% of 640 is 64 and 5% is 32. 64 + 32 = 96.":"Ang 10% ng 640 ay 64 at ang 5% ay 32. Kaya 64 + 32 = 96.",
"Article VII, Section 4: the President is elected for a term of six years and is not eligible for any re-election.":"Ayon sa Artikulo VII, Seksiyon 4, ang Pangulo ay inihahalal para sa anim na taon at hindi maaaring mahalal muli."
};
export default function LocalizedExplanation({text,originalFil=false}:{text:string;originalFil?:boolean}){const {lang}=useLanguage();const translated=explanations[text];return <><strong>{lang==="fil"?"Bakit: ":"Why: "}</strong><span lang={lang==="fil"&&(translated||originalFil)?"fil":"en"}>{lang==="fil"&&translated?translated:text}</span>{lang==="fil"&&!translated&&!originalFil&&<p className="translation-note">Paliwanag sa English — wala pang maingat na nasuring salin sa Filipino.</p>}</>;}
