
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import { Suspense } from "react";
import BankBrowser from "@/components/bank/BankBrowser";
import FormHead from "@/components/FormHead";
import { questionBank } from "@/lib/bank";

export const metadata: Metadata = {
  title: "Question bank",
  description: "Search and filter every hand-written practice item, with answers and explanations.",
};

export default function BankPage() {
  return (
    <div className="page">
      <FormHead
        form="07"
        section="Question bank ledger"
        eyebrow="Practice"
        title="Question bank"
        lede={`All ${questionBank.length} hand-written practice items, one line each. Filter by track or subject, search the text, and open a line to see its answer and explanation. Generated numerical drills are not listed here.`}
      />
      <Suspense fallback={<p className="muted"><T text="Loading the bank…"/></p>}>
        <BankBrowser />
      </Suspense>
    </div>
  );
}
