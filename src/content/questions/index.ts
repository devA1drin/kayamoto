import type { Question } from "../types";
import { verbalEnglish } from "./verbal-en";
import { verbalFilipino } from "./verbal-fil";
import { numerical } from "./numerical";
import { analytical } from "./analytical";
import { clerical } from "./clerical";
import { generalInfo } from "./general-info";
import { dictDiagnostic } from "./dict";
import { verbalEnglish2 } from "./verbal-en-2";
import { verbalFilipino2 } from "./verbal-fil-2";
import { numerical2 } from "./numerical-2";
import { analytical2 } from "./analytical-2";
import { clerical2 } from "./clerical-2";
import { generalInfo2 } from "./general-info-2";

/** All hand-authored questions. Order here has no effect on practice selection. */
export const questionBank: Question[] = [
  ...verbalEnglish,
  ...verbalEnglish2,
  ...verbalFilipino,
  ...verbalFilipino2,
  ...numerical,
  ...numerical2,
  ...analytical,
  ...analytical2,
  ...clerical,
  ...clerical2,
  ...generalInfo,
  ...generalInfo2,
  ...dictDiagnostic,
];
