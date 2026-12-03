import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import FormHead from "@/components/FormHead";
import RoomsHome from "@/components/rooms/RoomsHome";
export const metadata: Metadata = { title: "Study-group mock rooms", robots: { index: false } };
export default function RoomsPage() {
  return <div className="page">
    <FormHead form="17" section="Study rooms" eyebrow={<T text="Practice"/>} title={<T text="Study-group mock rooms"/>} lede={<T text="Take the same timed set together. Share the join code; the host starts the clock for everyone. Only a combined group result is shown, and only after every member submits."/>}/>
    <RoomsHome/>
  </div>;
}
