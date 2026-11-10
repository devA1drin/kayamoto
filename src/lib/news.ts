export type Agency = "cse" | "dict";
export interface NewsItem {
  agency: Agency;
  title: string;
  url: string;
  sourceDomain: string;
  publishedAt: string | null;
  summary: string | null;
  via: "official" | "google-news";
  relevant: boolean;
}
export interface NewsSourceStatus {
  name: string;
  agency: Agency;
  url: string;
  state: "ok" | "unavailable";
  count: number;
  detail: string;
}
export interface NewsReport { items: NewsItem[]; sources: NewsSourceStatus[]; checkedAt: string }
export const NEWS_TAG = "official-bulletin-v1";
export const NEWS_REVALIDATE_SECONDS = 10800;

export function examRelevant(title: string, agency: Agency): boolean {
  return agency === "cse"
    ? /\bCSE(?:-PPT)?\b|examinations?|exams?\b|examinees?|civil service ratin|report of ratin|eligibility|school assignments?/i.test(title)
    : /proficiency|certificat|\bILCDB\b|ICT competenc|diagnostic exam|programming exam/i.test(title);
}
export function filterNews(items: NewsItem[], agency: Agency | "all", allAgencyNews: boolean): NewsItem[] {
  return items.filter(i => (agency === "all" || i.agency === agency) && (allAgencyNews || i.relevant));
}
export function manilaNewsDate(iso: string, withTime = false): string {
  return new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", day: "numeric", month: "short", year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit", hour12: true } as const : {}) }).format(new Date(iso));
}
