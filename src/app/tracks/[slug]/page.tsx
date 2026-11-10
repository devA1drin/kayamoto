

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { trackBySlug, tracks } from "@/content/taxonomy";
import NewsStrip from "@/components/news/NewsStrip";
import DictTrack from "./DictTrack";
import ProTrack from "./ProTrack";
import SubTrack from "./SubTrack";

export function generateStaticParams() {
  return tracks.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tracks/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = trackBySlug(slug);
  return t ? { title: t.name, description: t.summary } : {};
}

async function TrackPageContent({ params }: { params: PageProps<"/tracks/[slug]">["params"] }) {
  const { slug } = await params;
  const track = trackBySlug(slug);
  if (!track) notFound();
  // Each track has its own object and layout: a booklet spread, a filing drawer, a blueprint.
  const content = track.id === "cse-pro" ? <ProTrack /> : track.id === "cse-sub" ? <SubTrack /> : <DictTrack />;
  return <>{content}<div className="page"><Suspense fallback={null}><NewsStrip agency={track.id === "dict" ? "dict" : "cse"} /></Suspense></div></>;
}

// Params are read inside Suspense so navigation can show the static shell instantly.
// Known params are prerendered at build time, so the fallback is rarely seen.
export default function TrackPage({ params }: PageProps<"/tracks/[slug]">) {
  return (
    <Suspense fallback={<div className="page" aria-busy="true" />}>
      <TrackPageContent params={params} />
    </Suspense>
  );
}
