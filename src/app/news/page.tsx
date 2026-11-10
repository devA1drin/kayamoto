import type { Metadata } from "next";
import { Suspense } from "react";
import NewsBoard from "@/components/news/NewsBoard";
import { getNews } from "@/lib/news-fetch";
export const metadata:Metadata={title:"Bulletin board · CSE & DICT news",description:"Official-domain CSE and DICT examination notices, source links and publication dates. Updated about every three hours."};
async function Board({searchParams}:Pick<PageProps<"/news">,"searchParams">) {
  const params=await searchParams;
  const agency=params.agency==='cse'||params.agency==='dict'?params.agency:'all';
  return <NewsBoard key={agency} report={await getNews()} initialAgency={agency}/>;
}
export default function NewsPage(props:PageProps<"/news">) {
  return <div className="page"><header className="form-head"><div className="form-head__control"><span className="control">Form CC-08 · Official-source bulletin</span><span className="control">CSE / DICT</span></div><div className="form-head__body"><p className="eyebrow">Notices, not rumours</p><h1>Bulletin board</h1><p className="lede">Exam announcements, schedules, results and certification updates from official agency domains. Read the original notice before making plans.</p></div></header><Suspense fallback={<p role="status">Checking the bulletin board…</p>}><Board {...props}/></Suspense></div>;
}
