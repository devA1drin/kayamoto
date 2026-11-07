import type { Question } from "../types";
import { verbalEnglish } from "./verbal-en";
import { verbalFilipino } from "./verbal-fil";
import { numerical } from "./numerical";
import { analytical } from "./analytical";
import { clerical } from "./clerical";
import { generalInfo } from "./general-info";
import { dictDiagnostic } from "./dict";

/** All hand-authored questions. Order here has no effect on practice selection. */
export const questionBank: Question[] = [
  ...verbalEnglish,
  ...verbalFilipino,
  ...numerical,
  ...analytical,
  ...clerical,
  ...generalInfo,
  ...dictDiagnostic,
];
