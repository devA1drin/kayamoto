import { expect,it } from "vitest";
import { readFileSync } from "node:fs";
import { filipino } from "../src/lib/translations";
it("provides reviewed Filipino instructions and disclosure labels for every checklist row",()=>{
 const source=readFileSync(new URL("../src/components/features/ExamChecklist.tsx",import.meta.url),"utf8");
 const entries=[...source.matchAll(/(?:text|label):"([^"]+)"/g)].map(m=>m[1]);
 expect(entries).toHaveLength(22);
 for(const text of entries)expect(filipino[text],text).toBeTruthy();
 expect(source).toContain("<T text={i.text}/>");expect(source).toContain("<T text={i.label}/>");
});
