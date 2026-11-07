import { cseLessons } from "./lessons-cse";
import { dictLessons } from "./lessons-dict";
import type { Lesson, SubjectId } from "./types";

export const lessons: Lesson[] = [...cseLessons, ...dictLessons];
export const lessonFor = (subject: SubjectId) => lessons.find((l) => l.subject === subject);
