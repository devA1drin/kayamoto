
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import { Suspense } from "react";
import SessionView from "@/components/session/SessionView";

export const metadata: Metadata = {
  title: "Practice set",
  robots: { index: false },
};

async function SessionFromParams({ params }: { params: PageProps<"/session/[id]">["params"] }) {
  const { id } = await params;
  return <SessionView id={id} />;
}

export default function SessionPage({ params }: PageProps<"/session/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="page" aria-busy="true">
          <p className="muted"><T text="Loading your set…"/></p>
        </div>
      }
    >
      <SessionFromParams params={params} />
    </Suspense>
  );
}
