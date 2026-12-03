"use client";
import { T } from "@/components/features/LanguageProvider";
export default function PrintButton({ label = "Print this sheet" }: { label?: string }) {
  return <button type="button" className="btn btn--primary no-print" onClick={() => window.print()}><T text={label}/></button>;
}
