

import type { Subject } from "@/content/types";

const LABELS: Record<Subject["coverageBasis"], { text: string; cls: string; title: string }> = {
  official: { text: "Official scope", cls: "tag--teal", title: "Named in a CSC examination announcement" },
  secondary: {
    text: "2023 FAQ (copy)",
    cls: "tag--ochre",
    title: "Named in a third-party copy of a 2023 DICT FAQ; confirm with DICT",
  },
  supplementary: { text: "Supplementary", cls: "", title: "Not in a verified coverage list; extra study" },
};

export default function BasisTag({ basis }: { basis: Subject["coverageBasis"] }) {
  const l = LABELS[basis];
  return (
    <span className={`tag ${l.cls}`} title={l.title}>
      {l.text}
    </span>
  );
}
