import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import FormHead from "@/components/FormHead";
import NotesIndex from "@/components/notes/NotesIndex";
export const metadata: Metadata = { title: "My notes", robots: { index: false } };
export default function NotesPage() {
  return <div className="page">
    <FormHead form="14" section="My notes" eyebrow={<T text="Study tools"/>} title={<T text="My notes"/>} lede={<T text="Your private lesson notes and highlights. Saved in this browser; when signed in they sync to your account and only you can read them."/>}/>
    <NotesIndex/>
  </div>;
}
