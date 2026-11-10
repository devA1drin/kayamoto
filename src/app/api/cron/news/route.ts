import { refreshAuthorized } from "@/lib/news-auth";
import { revalidateTag } from "next/cache";
import { NEWS_TAG } from "@/lib/news";
import { getNews } from "@/lib/news-fetch";
export async function GET(request:Request) {
  if(!refreshAuthorized(request.headers.get('authorization'),process.env.CRON_SECRET)) return Response.json({error:"Unauthorized"},{status:401});
  revalidateTag(NEWS_TAG,{expire:0});
  const report=await getNews();
  return Response.json({checkedAt:report.checkedAt,items:report.items.length},{headers:{"Cache-Control":"no-store"}});
}
