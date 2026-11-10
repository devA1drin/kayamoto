import { load } from "cheerio";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { examRelevant, type Agency, type NewsItem } from "./news";

export function officialDomain(value: string, agency: Agency): string | null {
  try {
    const u = new URL(value);
    const base = agency === "cse" ? "csc.gov.ph" : "dict.gov.ph";
    const host = u.hostname.toLowerCase();
    return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password &&
      (host === base || host.endsWith(`.${base}`)) ? host.replace(/^www\./, "") : null;
  } catch { return null; }
}
export function plainText(value: unknown): string {
  if (typeof value !== "string") return "";
  return load(value).text().replace(/\s+/g, " ").trim();
}
export function publicationDate(value: unknown): string | null {
  const s = typeof value === "string" ? value.trim().replace(/^Published\s*:\s*/i, "") : "";
  if (!s) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(s) ? `${s}T00:00:00+08:00` : s;
  const d = new Date(dateOnly);
  return Number.isFinite(d.getTime()) ? d.toISOString() : null;
}
function articleUrl(value: unknown, agency: Agency, google: boolean): string | null {
  if (typeof value !== "string") return null;
  try {
    const u = new URL(value);
    if (u.username || u.password) return null;
    if (officialDomain(u.href, agency)) {
      u.protocol = "https:";
      u.hash = "";
      for (const key of [...u.searchParams.keys()]) if (/^utm_|^(fbclid|gclid)$/i.test(key)) u.searchParams.delete(key);
      return u.href;
    }
    if (google && u.protocol === "https:" && u.hostname === "news.google.com" && /^\/(rss\/)?articles\/[A-Za-z0-9_-]+$/.test(u.pathname)) return u.href;
  } catch { /* Reject malformed links, not just their labels. */ }
  return null;
}
function usefulTitle(title: string): boolean {
  return title.length >= 8 && title.length <= 2000 &&
    !/^(CSC eServe|CSC Online Civil Service Examination Application System|ONSA\b|CSC Regional Office|Department of Information and Communications Technology\s*(?:-|$)|CP Portal\b|.*\| Login)/i.test(title);
}

/** Parse only public RSS/Atom data. No private Google decoding endpoints or generated excerpts. */
export function parseFeed(xml: string, agency: Agency, google = false): NewsItem[] {
  if (xml.length > 2_000_000 || /<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) throw new Error("Invalid feed");
  const doc = new XMLParser({ ignoreAttributes: false, parseTagValue: false, trimValues: true }).parse(xml);
  const channel = doc.rss?.channel;
  const records = channel?.item ?? doc.feed?.entry;
  if (!records) {
    if (channel || doc.feed) return [];
    throw new Error("Not an RSS or Atom feed");
  }
  const result: NewsItem[] = [];
  for (const row of (Array.isArray(records) ? records : [records]).slice(0, 100)) {
    const title = plainText(typeof row.title === "object" ? row.title["#text"] : row.title);
    const source = google ? row.source?.["@_url"] : agency === "cse" ? "https://csc.gov.ph" : "https://dict.gov.ph";
    const domain = officialDomain(source, agency);
    const link = Array.isArray(row.link) ? row.link.find((l: { "@_rel"?: string }) => !l["@_rel"] || l["@_rel"] === "alternate") : row.link;
    const url = articleUrl(typeof link === "object" ? link?.["@_href"] : link, agency, google);
    if (!domain || !url || !usefulTitle(title)) continue;
    const excerpt = google ? "" : plainText(row.description ?? row.summary?.["#text"] ?? row.summary);
    result.push({ agency, title, url, sourceDomain: officialDomain(url, agency) ?? domain,
      publishedAt: publicationDate(row.pubDate ?? row.published ?? row.updated),
      summary: excerpt && excerpt.length <= 1000 ? excerpt : null,
      via: google ? "google-news" : "official", relevant: examRelevant(title, agency) });
  }
  return result;
}

/** Joomla/WordPress/article semantic selectors, with no dependency on a single CMS class. */
export function parseOfficialListing(html: string, baseUrl: string, agency: Agency): NewsItem[] {
  if (html.length > 2_000_000 || !officialDomain(baseUrl, agency)) throw new Error("Invalid listing");
  const $ = load(html);
  const out: NewsItem[] = [];
  $("article, [itemprop='blogPost'], .com-content-category-blog__item, .blog .item").each((_, node) => {
    const article = $(node);
    const anchor = article.find("h2 a, h3 a, a[itemprop='url']").first();
    const title = anchor.text().replace(/\s+/g, " ").trim();
    const href = anchor.attr("href");
    if (!href || !usefulTitle(title)) return;
    let resolved: string;
    try { resolved = new URL(href, baseUrl).href; } catch { return; }
    const url = articleUrl(resolved, agency, false);
    if (!url) return;
    const date = article.find("time[datetime]").first().attr("datetime") ?? article.find(".published, time").first().text();
    const excerpt = article.find("p").first().text().replace(/\s+/g, " ").trim();
    out.push({ agency, title, url, sourceDomain: officialDomain(url, agency)!, publishedAt: publicationDate(date),
      summary: excerpt && excerpt.length <= 1000 ? excerpt : null, via: "official", relevant: examRelevant(title, agency) });
  });
  return dedupeNews(out);
}
export function dedupeNews(items: NewsItem[]): NewsItem[] {
  const map = new Map<string, NewsItem>();
  for (const item of items) {
    const key = `${item.agency}:${item.title.replace(/\s+-\s+(Civil Service Commission|Department of Information and Communications Technology.*)$/i, "").toLocaleLowerCase("en")}`;
    const old = map.get(key);
    if (!old || (item.via === "official" && old.via !== "official") || (item.via === old.via && (item.publishedAt ?? "") > (old.publishedAt ?? ""))) map.set(key, item);
  }
  return [...map.values()].sort((a,b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "") || a.title.localeCompare(b.title));
}
