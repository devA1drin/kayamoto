
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import ReviewView from "@/components/ReviewView";
import SpacedReview from "@/components/features/SpacedReview";
import Link from "next/link";
import { LAST_VERIFIED } from "@/content/sources";

export const metadata: Metadata = {
  title: "Review",
  description: "Your bookmarked items and the items you most recently got wrong.",
};

export default function ReviewPage() {
  return (
    <div className="page">
      <header className="form-head">
        <div className="form-head__control">
          <span className="control"><T text="Form CC-05 · Items for review"/></span>
          <span className="control"><T text="Facts rev. "/>{LAST_VERIFIED}</span>
        </div>
        <div className="form-head__body">
        <p className="eyebrow"><T text="Practice"/></p>
        <h1><T text="Review"/></h1>
        <p className="lede"><T text=" Mistakes are items whose latest submitted attempt was wrong; answer one correctly in a later set and it leaves this list. Bookmarks stay until you remove them. "/></p>
      </div>
      </header>
      <SpacedReview />
      <p className="row"><Link className="btn btn--quiet btn--small" href="/review/print"><T text="Print my mistakes"/></Link></p>
      <ReviewView />
    </div>
  );
}
