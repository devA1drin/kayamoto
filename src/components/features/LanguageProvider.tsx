"use client";
import { createContext,useContext,useEffect,useSyncExternalStore,type ReactNode } from "react";
import { filipino } from "@/lib/translations";
type Lang="en"|"fil";
const Context=createContext<{lang:Lang;setLang:(lang:Lang)=>void}>({lang:"en",setLang:()=>{}});
function subscribe(callback:()=>void){window.addEventListener("storage",callback);window.addEventListener("kaya-language",callback);return()=>{window.removeEventListener("storage",callback);window.removeEventListener("kaya-language",callback);};}
function snapshot():Lang{try{return localStorage.getItem("kaya:language")==="fil"?"fil":"en";}catch{return "en";}}
export function useLanguage(){return useContext(Context);}
export function translate(text:string,lang:Lang):string{if(lang==="en")return text;const key=text.trim();if(key.startsWith("Signed in as @"))return key.replace("Signed in as @","Naka-sign in bilang @");const direct=filipino[key];if(direct)return text.replace(key,direct);if(/^Start a full-length (.+) mock\?$/.test(key))return key.replace(/^Start a full-length (.+) mock\?$/, "Simulan ang buong pagsubok sa $1?");if(/^\d+ hours?/.test(key))return key.replace(/hours?/g,"oras").replace(/minutes?/g,"minuto");return text;}
export function T({text}:{text:ReactNode}){const {lang}=useLanguage();return typeof text==="string"?translate(text,lang):text;}
export function LanguageControls(){const {lang,setLang}=useLanguage();return <div className="lang-controls" role="group" aria-label="Wika / Language"><button aria-pressed={lang==="en"} onClick={()=>setLang("en")}>EN</button><button aria-pressed={lang==="fil"} onClick={()=>setLang("fil")}>FIL</button></div>;}
export default function LanguageProvider({children}:{children:ReactNode}){const lang=useSyncExternalStore(subscribe,snapshot,()=>"en" as Lang);useEffect(()=>{document.documentElement.lang=lang;},[lang]);const setLang=(next:Lang)=>{try{localStorage.setItem("kaya:language",next);}catch{}window.dispatchEvent(new Event("kaya-language"));};return <Context value={{lang,setLang}}>{children}</Context>;}
