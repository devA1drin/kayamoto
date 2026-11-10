import { readFileSync } from "node:fs";
import { describe, expect, it, vi, afterEach } from "vitest";
import { dedupeNews, officialDomain, parseFeed, parseOfficialListing, publicationDate } from "@/lib/news-parsers";
import { examRelevant, filterNews, manilaNewsDate } from "@/lib/news";
import { refreshAuthorized } from "@/lib/news-auth";
import { fetchNewsReport } from "@/lib/news-fetch";
const fixture=(name:string)=>readFileSync(new URL(`./fixtures/news/${name}`,import.meta.url),'utf8');

describe('official bulletin parsers',()=>{
 it('parses real saved Google feeds, preserves exact titles, domains, and dates without index summaries',()=>{
  const cse=parseFeed(fixture('csc-google-news.xml'),'cse',true);const dict=parseFeed(fixture('dict-google-news.xml'),'dict',true);
  expect(cse.length).toBeGreaterThan(20);expect(dict.length).toBeGreaterThan(10);
  const actual=cse.find(i=>i.title==='Mark your calendars: Civil service exams online application starts 2 November - Civil Service Commission');
  expect(actual?.publishedAt).toBe('2026-10-29T07:00:00.000Z');expect(actual?.summary).toBeNull();expect(actual?.sourceDomain).toBe('csc.gov.ph');expect(actual?.via).toBe('google-news');expect(actual?.relevant).toBe(true);
  expect(cse.every(i=>officialDomain(`https://${i.sourceDomain}`,'cse'))).toBe(true);
 });
 it('parses semantic Joomla markup and its own excerpt, normalizes links and removes duplicate CMS containers',()=>{
  const items=parseOfficialListing(fixture('csc-listing.html'),'https://csc.gov.ph/news','cse');expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({title:'CSE-PPT & examination notice',url:'https://csc.gov.ph/fixture-exam-notice',publishedAt:'2026-10-28T16:00:00.000Z',summary:'Exact agency excerpt for the parser contract.',via:'official'});
 });
 it('accepts official RSS and Atom, preserves missing dates, and strips unsafe markup without rendering HTML',()=>{
  const rss='<rss><channel><item><title>ICT proficiency &amp; certification</title><link>https://dict.gov.ph/exam</link><description>&lt;b&gt;Agency excerpt.&lt;/b&gt;</description></item></channel></rss>';
  expect(parseFeed(rss,'dict')[0]).toMatchObject({title:'ICT proficiency & certification',summary:'Agency excerpt.',publishedAt:null,relevant:true});
  const atom='<feed><entry><title>Exam schedule</title><link href="https://csc.gov.ph/exam"/><published>2026-10-01T00:00:00Z</published></entry></feed>';
  expect(parseFeed(atom,'cse')[0].publishedAt).toBe('2026-10-01T00:00:00.000Z');
 });
 it('rejects malformed XML, DTD/entity expansion, oversized feeds, and challenge pages',()=>{
  for(const bad of ['<rss><broken></rss>','<!DOCTYPE rss [<!ENTITY bad "oops">]><rss/>','x'.repeat(2_000_001),fixture('cloudflare.html')])expect(()=>parseFeed(bad,'cse')).toThrow();
  expect(parseOfficialListing(fixture('cloudflare.html'),'https://csc.gov.ph/news','cse')).toEqual([]);
 });
 it('rejects forged source hosts, unrelated aggregators, protocol injection and off-domain articles',()=>{
  for(const host of ['https://csc.gov.ph.evil.test','https://evilcsc.gov.ph','javascript:alert(1)','https://user:pass@csc.gov.ph'])expect(officialDomain(host,'cse')).toBeNull();
  expect(officialDomain('https://ro1.csc.gov.ph','cse')).toBe('ro1.csc.gov.ph');
  const xml=(source:string,link:string)=>`<rss><channel><item><title>CSE examination schedule</title><source url="${source}">Agency</source><link>${link}</link></item></channel></rss>`;
  expect(parseFeed(xml('https://csc.gov.ph.evil.test','https://news.google.com/rss/articles/abc'),'cse',true)).toEqual([]);
  expect(parseFeed(xml('https://csc.gov.ph','https://evil.test/article'),'cse',true)).toEqual([]);
  expect(parseFeed(xml('https://csc.gov.ph','https://news.google.com.evil.test/rss/articles/abc'),'cse',true)).toEqual([]);
 });
 it('prefers direct official articles when a Google headline has an agency suffix without changing displayed titles',()=>{
  const index=parseFeed(fixture('csc-google-news.xml'),'cse',true).find(i=>i.title.startsWith('Mark your calendars:'))!;
  const official={...index,title:index.title.replace(' - Civil Service Commission',''),url:'https://csc.gov.ph/exam-notice',via:'official' as const};
  expect(dedupeNews([index,official])).toEqual([official]);
 });
 it('filters by agency and exam relevance while retaining honestly dated older notices',()=>{
  const items=[...parseFeed(fixture('csc-google-news.xml'),'cse',true),...parseFeed(fixture('dict-google-news.xml'),'dict',true)];
  expect(filterNews(items,'cse',false).every(i=>i.agency==='cse'&&i.relevant)).toBe(true);
  expect(filterNews(items,'all',true).length).toBeGreaterThan(filterNews(items,'all',false).length);
  expect(examRelevant('ICT Proficiency Certification Examination','dict')).toBe(true);expect(examRelevant('Digital safety summit','dict')).toBe(false);
  expect(manilaNewsDate('2026-11-09T17:00:00Z')).toBe('Nov 10, 2026');expect(publicationDate('not a date')).toBeNull();
 });
});
afterEach(()=>vi.unstubAllGlobals());
it('retains working source items during other source outages, without fake fallback entries',async()=>{
 vi.stubGlobal('fetch',vi.fn(async(url:string)=> url.includes('news.google.com')?new Response(fixture(url.includes('dict.gov.ph')?'dict-google-news.xml':'csc-google-news.xml')):new Response('Unavailable',{status:403})));
 const r=await fetchNewsReport();expect(r.items.length).toBeGreaterThan(20);expect(r.sources.some(s=>s.state==='unavailable')).toBe(true);expect(r.sources.some(s=>s.state==='ok')).toBe(true);expect(Number.isNaN(Date.parse(r.checkedAt))).toBe(false);
});
it('handles total outages with an empty, explicitly unavailable report, never invented headlines',async()=>{
 vi.stubGlobal('fetch',vi.fn(async()=>{throw new Error('offline')}));const r=await fetchNewsReport();expect(r.items).toEqual([]);expect(r.sources.every(s=>s.state==='unavailable')).toBe(true);
});

it('requires the exact nonempty refresh secret and safely rejects malformed or unicode headers',()=>{
 expect(refreshAuthorized('Bearer abc','abc')).toBe(true);expect(refreshAuthorized(null,'abc')).toBe(false);expect(refreshAuthorized('Bearer wrong','abc')).toBe(false);expect(refreshAuthorized('Bearer ééé','abc')).toBe(false);expect(refreshAuthorized('Bearer ',undefined)).toBe(false);expect(refreshAuthorized('Bearer ','')).toBe(false);
});
