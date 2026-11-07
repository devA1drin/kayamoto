import type { Metadata } from "next";
import HistoryView from "@/components/HistoryView";

export const metadata: Metadata = { title: "History" };

export default function HistoryPage() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Practice</p>
        <h1>History</h1>
        <p className="lede">Every set started in this browser, newest first. Open a submitted set to review it.</p>
      </header>
      <HistoryView />
    </div>
  );
}
