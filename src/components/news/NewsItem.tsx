
import { T } from "@/components/features/LanguageProvider";
import { manilaNewsDate, type NewsItem as Item } from "@/lib/news";
import styles from "./news.module.css";

export default function NewsItem({item,compact=false}:{item:Item;compact?:boolean}) {
  return <article className={styles.item} data-news-item data-agency={item.agency}>
    <div className={styles.meta}><span>{item.sourceDomain}</span><span>{item.publishedAt ? <time dateTime={item.publishedAt}>{manilaNewsDate(item.publishedAt)}<T text=" · Manila"/></time> : "Publication date not supplied"}</span></div>
    <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
    {!compact && item.summary && <p className={styles.excerpt}>{item.summary}</p>}
    <p className={styles.origin}><T text={item.via === "google-news" ? "Official-domain result · opens the original through Google News ↗" : "Read the original on the agency website ↗"}/></p>
  </article>;
}
