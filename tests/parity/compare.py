#!/usr/bin/env python3
"""Compare Next.js master content/selections with the Rust port. Exit 1 on any mismatch.

Usage:
  git archive master | tar -x -C /tmp/km-master
  ESBUILD=/path/to/esbuild tests/parity/run.sh /tmp/km-master
"""
import json, sys

master = json.load(open(sys.argv[1]))
rust = json.load(open(sys.argv[2]))

def norm(v):
    """Drop null optional fields and compare structurally."""
    if isinstance(v, dict):
        # Absent, null and empty-list optional fields are equivalent.
        return {k: norm(x) for k, x in v.items() if x is not None and x != []}
    if isinstance(v, list):
        return [norm(x) for x in v]
    return v

rows = []
def check(label, a, b, count_a=None, count_b=None):
    ok = json.dumps(norm(a), sort_keys=True, ensure_ascii=False) == json.dumps(norm(b), sort_keys=True, ensure_ascii=False)
    rows.append((label, count_a, count_b, ok))

qb_m, qb_r = master["questionBank"], rust["questionBank"]
check("Hand-authored questions (incl. all *-2.ts banks)", qb_m, qb_r, len(qb_m), len(qb_r))
gm, gr = master["generated"], rust["generated"]
gen_same = sum(1 for k, q in gm.items() if k in gr and norm(q) == norm(gr[k]))
rows.append(("Generated numerical drills (8 templates x 400 seeds)", len(gm), sum(1 for v in gr.values() if v is not None), gen_same == len(gm)))
check("generateSet ids (5 seeds x 150)", master["sets"], rust["sets"], len(master["sets"]), len(rust["sets"]))
check("Full mock selections (150 / 145 items, 14 seeds)", master["mocks"], rust["mocks"], len(master["mocks"]), len(rust["mocks"]))
check("Practice selections (48 cases)", master["practice"], rust["practice"], len(master["practice"]), len(rust["practice"]))
check("Choice display order (bank + generated)", master["order"], rust["order"], len(master["order"]), len(rust["order"]))
ww_m = sum(len(v) for v in master["whyWrong"].values()); ww_r = sum(len(v) for v in rust["whyWrong"].values())
check("Why-wrong notes (questions / notes)", master["whyWrong"], rust["whyWrong"], f"{len(master['whyWrong'])} q / {ww_m} notes", f"{len(rust['whyWrong'])} q / {ww_r} notes")
check("FIL translations", master["filipino"], rust["filipino"], len(master["filipino"]), len(rust["filipino"]))
check("Lessons", master["lessons"], rust["lessons"], len(master["lessons"]), len(rust["lessons"]))
check("Sources", master["sources"], rust["sources"], len(master["sources"]), len(rust["sources"]))
check("CSE format facts", master["cseFormat"], rust["cseFormat"], len(master["cseFormat"]), len(rust["cseFormat"]))
check("DICT facts", master["dictFacts"], rust["dictFacts"], len(master["dictFacts"]), len(rust["dictFacts"]))
check("Hands-on areas", master["handsOnAreas"], rust["handsOnAreas"], len(master["handsOnAreas"]), len(rust["handsOnAreas"]))
check("Hands-on exercises", master["handsOnTasks"], rust["handsOnTasks"], len(master["handsOnTasks"]), len(rust["handsOnTasks"]))
check("Hands-on solutions", master["handsOnSolutions"], rust["handsOnSolutions"], len(master["handsOnSolutions"]), len(rust["handsOnSolutions"]))
check("Glossary terms", master["glossary"], rust["glossary"], len(master["glossary"]), len(rust["glossary"]))
check("Subjects", master["subjects"], rust["subjects"], len(master["subjects"]), len(rust["subjects"]))
check("Tracks", master["tracks"], rust["tracks"], len(master["tracks"]), len(rust["tracks"]))

print(f"{'Check':52} {'master':>18} {'rust':>18}  result")
bad = 0
for label, a, b, ok in rows:
    bad += not ok
    print(f"{label:52} {str(a):>18} {str(b):>18}  {'IDENTICAL' if ok else 'MISMATCH'}")
sys.exit(1 if bad else 0)
