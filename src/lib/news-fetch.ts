import { cacheLife, cacheTag } from "next/cache";
import { dedupeNews, parseFeed, parseOfficialListing } from "./news-parsers";
import { NEWS_REVALIDATE_SECONDS, NEWS_TAG, type Agency, type NewsItem, type NewsReport, type NewsSourceStatus } from "./news";

type Source = { name: string; agency: Agency; url: string; kind: "rss" | "google" | "html" };
const google = (query: string) => `https://news.google.com/rss/search?${new URLSearchParams({q:query,hl:"en-PH",gl:"PH",ceid:"PH:en"})}`;
export const newsSources: Source[] = [
  { name:"CSC official news listing",agency:"cse",url:"https://csc.gov.ph/news",kind:"html" },
  { name:"CSC official RSS",agency:"cse",url:"https://csc.gov.ph/news?format=feed&type=rss",kind:"rss" },
  { name:"CSC examination announcements",agency:"cse",url:"https://csc.gov.ph/exam-announcements",kind:"html" },
  { name:"DICT official RSS",agency:"dict",url:"https://dict.gov.ph/feed/",kind:"rss" },
  { name:"ILCDB official RSS",agency:"dict",url:"https://ilcdb.dict.gov.ph/feed/",kind:"rss" },
  { name:"Google News index · csc.gov.ph",agency:"cse",url:google("site:csc.gov.ph"),kind:"google" },
  { name:"Google News index · DICT certification",agency:"dict",url:google("site:dict.gov.ph (proficiency OR certification OR ILCDB)"),kind:"google" },
  { name:"Google News index · CSC examinations",agency:"cse",url:google("site:csc.gov.ph (CSE OR examination OR exam)"),kind:"google" },
  { name:"Google News index · dict.gov.ph",agency:"dict",url:google("site:dict.gov.ph"),kind:"google" },
];
async function fetchSource(source: Source): Promise<{items:NewsItem[];status:NewsSourceStatus}> {
  const status: NewsSourceStatus = {name:source.name,agency:source.agency,url:source.url,state:"unavailable",count:0,detail:"Source temporarily unavailable"};
  try {
    const response = await fetch(source.url, { cache:"no-store", signal:AbortSignal.timeout(8000), headers:{ Accept:source.kind === "html" ? "text/html" : "application/rss+xml, application/atom+xml, application/xml, text/xml" } });
    if (!response.ok) return {items:[],status:{...status,detail:`HTTP ${response.status}; other sources are still checked`}};
    // Stream size limit applies even when Content-Length is missing or incorrect.
    const reader=response.body?.getReader(); if (!reader) throw new Error("Empty response");
    const chunks: Uint8Array[]=[];let size=0;
    try { while(true) {const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2_000_000)throw new Error("Oversized response");chunks.push(value);} }
    finally { await reader.cancel().catch(()=>{}); }
    const text=new TextDecoder().decode(Buffer.concat(chunks));
    const items=source.kind === "html" ? parseOfficialListing(text,source.url,source.agency) : parseFeed(text,source.agency,source.kind === "google");
    return {items,status:{...status,state:"ok",count:items.length,detail:items.length ? "Retrieved successfully" : "No matching entries in the current source"}};
  } catch { return {items:[],status}; }
}
export async function fetchNewsReport(): Promise<NewsReport> {
  const result=await Promise.all(newsSources.map(fetchSource));
  return {items:dedupeNews(result.flatMap(r=>r.items)),sources:result.map(r=>r.status),checkedAt:new Date().toISOString()};
}
export async function getNews(): Promise<NewsReport> {
  "use cache";
  cacheLife({stale:300,revalidate:NEWS_REVALIDATE_SECONDS,expire:86400});
  cacheTag(NEWS_TAG);
  return fetchNewsReport();
}
