import { refreshAuthorized } from "@/lib/news-auth";
import { revalidateTag } from "next/cache";
import { NEWS_TAG } from "@/lib/news";
import { getNews } from "@/lib/news-fetch";
export async function GET(request:Request) {
  if(!refreshAuthorized(request.headers.get('authorization'),process.env.CRON_SECRET)) return Response.json({error:"Unauthorized"},{status:401});
  revalidateTag(NEWS_TAG,{expire:0});
  const report=await getNews();
  const supabase=await keepAccountServiceAwake();
  return Response.json({checkedAt:report.checkedAt,items:report.items.length,supabase},{headers:{"Cache-Control":"no-store"}});
}

/** Free-tier Supabase projects pause after a quiet week, which silently breaks sign-in and every practice button. A daily read keeps it active. */
async function keepAccountServiceAwake():Promise<string>{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return "not-configured";
  try{const r=await fetch(`${url}/rest/v1/rpc/get_site_counters`,{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:"{}",cache:"no-store",signal:AbortSignal.timeout(8000)});return r.ok?"ok":`http-${r.status}`;}catch{return "unreachable";}
}
