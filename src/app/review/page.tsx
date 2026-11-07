import type { Metadata } from "next";
import ReviewView from "@/components/ReviewView";

export const metadata: Metadata = {
  title: "Review",
  description: "Your bookmarked items and the items you most recently got wrong.",
};

export default function ReviewPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Practice</p>
        <h1>Review</h1>
        <p className="lede">
          Mistakes are items whose latest submitted attempt was wrong; answer one correctly in a later set and it
          leaves this list. Bookmarks stay until you remove them.
        </p>
      </header>
      <ReviewView />
    </div>
  );
}
