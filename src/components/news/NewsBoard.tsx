"use client";
import { T } from "@/components/features/LanguageProvider";

import { useState } from "react";
import { filterNews, manilaNewsDate, type Agency, type NewsReport } from "@/lib/news";
import NewsItem from "./NewsItem";
import styles from "./news.module.css";

export default function NewsBoard({report,initialAgency="all"}:{report:NewsReport;initialAgency?:Agency|"all"}) {
  const [agency,setAgency]=useState<Agency|"all">(initialAgency);
  const [all,setAll]=useState(false);
  const [limit,setLimit]=useState(12);
  const items=filterNews(report.items,agency,all);
  const status=report.sources.filter(s=>agency==="all"||s.agency===agency);
  return <>
    <div className={styles.filters} aria-label="Bulletin filters">
      <div className={styles.buttons} role="group" aria-label="Agency">{([['all','Both agencies'],['cse','CSE · CSC'],['dict','DICT']] as const).map(([value,label])=><button key={value} className={`btn btn--small ${agency===value?'':'btn--quiet'}`} aria-pressed={agency===value} onClick={()=>{setAgency(value);setLimit(12);}}>{label}</button>)}</div>
      <label className={styles.toggle}><input type="checkbox" checked={all} onChange={e=>{setAll(e.target.checked);setLimit(12);}} /><T text=" All agency news "/><span className="small muted"><T text="(not just exams)"/></span></label>
    </div>
    <div className={styles.check}><p><strong>{items.length.toLocaleString('en-PH')}</strong> <T text={all?'agency':'exam-related'}/><T text=" items · Last checked "/><time dateTime={report.checkedAt}>{manilaNewsDate(report.checkedAt,true)}<T text=" · Manila"/></time></p><p className="small muted"><T text="Checks about every 3 hours when visited, plus a daily refresh. Headlines and dates are supplied by the sources, not written by this reviewer."/></p></div>
    <details className={styles.sources}><summary><T text="Source availability & how this board works"/></summary><p><T text="Agency pages are tried first. Where they are unavailable, the labelled Google News feeds are restricted to csc.gov.ph or dict.gov.ph and their official subdomains. Google News links open its redirect to the original; they are not direct agency URLs. Indexed dates may differ from an agency’s publication date. Older notices keep their original dates. Always check the original before applying or travelling."/></p><ul>{status.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a><T text=": "/><T text={s.state==='ok'?`${s.count} entries retrieved`:s.detail}/></li>)}</ul><p><T text="No account, personal data or paid news service is used. No generated summaries. Refreshes are cached; this is not an instant alert service."/></p></details>
    <div className={styles.list} aria-live="polite" aria-label="News items">{items.length ? items.slice(0,limit).map(i=><NewsItem key={`${i.agency}:${i.url}`} item={i}/>) : <div className={styles.empty}><h2><T text="No exam notices found in the current feeds"/></h2><p><T text="That does not mean there are no announcements. Try “All agency news”, or check "/><a href="https://csc.gov.ph/"><T text="csc.gov.ph"/></a><T text=" and "/><a href="https://dict.gov.ph/"><T text="dict.gov.ph"/></a><T text=" directly. A source may be temporarily unavailable."/></p></div>}</div>
    {items.length>limit && <button className="btn btn--quiet" onClick={()=>setLimit(n=>n+12)}><T text="Show 12 more notices"/></button>}
  </>;
}
