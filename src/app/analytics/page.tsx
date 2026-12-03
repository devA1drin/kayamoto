import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import FormHead from "@/components/FormHead";
import AnalyticsView from "@/components/analytics/AnalyticsView";
export const metadata: Metadata = { title: "Score and timing analytics", robots: { index: false } };
export default function AnalyticsPage() {
  return <div className="page">
    <FormHead form="16" section="Analytics" eyebrow={<T text="Practice"/>} title={<T text="Score and timing analytics"/>} lede={<T text="Trends from your own submitted sets and mocks. Practice-based only: these numbers are not predictions of an official rating."/>}/>
    <AnalyticsView/>
  </div>;
}
