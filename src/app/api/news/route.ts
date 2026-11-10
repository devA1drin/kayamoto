import { getNews } from "@/lib/news-fetch";
import { filterNews, NEWS_REVALIDATE_SECONDS } from "@/lib/news";
export async function GET() {
  const report=await getNews();
  return Response.json({...report,counts:{all:report.items.length,cse:filterNews(report.items,'cse',true).length,dict:filterNews(report.items,'dict',true).length,examRelevant:filterNews(report.items,'all',false).length},revalidateSeconds:NEWS_REVALIDATE_SECONDS},{headers:{"Cache-Control":"no-store"}});
}
