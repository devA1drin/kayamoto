import type { HandsOnArea } from "@/content/types";

export interface AreaRecordGroup {
  key: string;
  no: string;
  title: string;
  subSkills: string[];
  inFaq2023: boolean;
  subSkillsOurs?: boolean;
  exercises: { id: string; title: string; level: string }[];
}

export function toGroups(areas: HandsOnArea[], tasks: { id: string; title: string; area: string | null; difficulty: string }[]): AreaRecordGroup[] {
  const label = (d: string) => (d === "warm-up" ? "warm-up" : d === "exam-level" ? "exam-level" : "capstone");
  const groups: AreaRecordGroup[] = areas.map((a) => ({
    key: `area:${a.id}`,
    no: String(a.no).padStart(2, "0"),
    title: a.title,
    subSkills: a.subSkills,
    inFaq2023: a.inFaq2023,
    subSkillsOurs: a.subSkillsOurs,
    exercises: tasks.filter((t) => t.area === a.id).map((t) => ({ id: t.id, title: t.title, level: label(t.difficulty) })),
  }));
  groups.push({
    key: "area:capstone",
    no: "C",
    title: "Six-hour rehearsals",
    subSkills: ["All seven areas in one sitting"],
    inFaq2023: true,
    exercises: tasks.filter((t) => t.area === null).map((t) => ({ id: t.id, title: t.title, level: "capstone" })),
  });
  return groups;
}

