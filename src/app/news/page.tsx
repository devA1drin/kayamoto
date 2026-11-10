
import { T } from "@/components/features/LanguageProvider";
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
  return <div className="page"><header className="form-head"><div className="form-head__control"><span className="control"><T text="Form CC-08 · Official-source bulletin"/></span><span className="control"><T text="CSE / DICT"/></span></div><div className="form-head__body"><p className="eyebrow"><T text="Notices, not rumours"/></p><h1><T text="Bulletin board"/></h1><p className="lede"><T text="Exam announcements, schedules, results and certification updates from official agency domains. Read the original notice before making plans."/></p></div></header><Suspense fallback={<p role="status"><T text="Checking the bulletin board…"/></p>}><Board {...props}/></Suspense></div>;
}
