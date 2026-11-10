
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";
import { filterNews, manilaNewsDate, type Agency } from "@/lib/news";
import { getNews } from "@/lib/news-fetch";
import NewsItem from "./NewsItem";
import styles from "./news.module.css";
export default async function NewsStrip({agency}:{agency?:Agency}) {
  const report=await getNews();const items=filterNews(report.items,agency??"all",false).slice(0,3);
  return <section className={styles.strip} aria-label={agency==='dict'?"Latest DICT bulletins":"Latest examination bulletins"}>
    <div className="section-head"><h2><T text="Bulletin board"/></h2><Link href={`/news${agency?`?agency=${agency}`:''}`}><T text="All notices →"/></Link></div>
    {items.length ? <div className={styles.stripList}>{items.map(i=><NewsItem key={i.url} item={i} compact/>)}</div> : <p className="small muted"><T text="No current exam notices in the available feed. "/><Link href={`/news${agency?`?agency=${agency}`:''}`}><T text="Check source availability and all agency news."/></Link></p>}
    <p className={styles.origin}><T text="Last checked "/>{manilaNewsDate(report.checkedAt,true)}<T text=" · Manila · Official-domain headlines, including labelled Google News index links."/></p>
  </section>;
}
