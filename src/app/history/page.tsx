
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import HistoryView from "@/components/HistoryView";
import { LAST_VERIFIED } from "@/content/sources";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <div className="page">
      <header className="form-head">
        <div className="form-head__control">
          <span className="control"><T text="Form CC-06 · Session history"/></span>
          <span className="control"><T text="Facts rev. "/>{LAST_VERIFIED}</span>
        </div>
        <div className="form-head__body">
        <p className="eyebrow"><T text="Practice"/></p>
        <h1><T text="History"/></h1>
        <p className="lede"><T text="Every set started in this browser, newest first. Open a submitted set to review it."/></p>
      </div>
      </header>
      <HistoryView />
    </div>
  );
}
