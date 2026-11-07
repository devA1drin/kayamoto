import type { Metadata } from "next";
import { Suspense } from "react";
import BankBrowser from "@/components/bank/BankBrowser";
import { questionBank } from "@/lib/bank";

export const metadata: Metadata = {
  title: "Question bank",
  description: "Search and filter every hand-written practice item, with answers and explanations.",
};

export default function BankPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Practice</p>
        <h1>Question bank</h1>
        <p className="lede">
          All {questionBank.length} hand-written practice items. Filter by track or subject, search the text, and
          open an item to see its answer and explanation. Generated numerical drills are not listed here.
        </p>
      </header>
      <Suspense fallback={<p className="muted">Loading the bank…</p>}>
        <BankBrowser />
      </Suspense>
    </div>
  );
}
