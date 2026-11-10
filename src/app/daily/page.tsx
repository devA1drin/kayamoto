
import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import DailyQuestion from "@/components/features/DailyQuestion";
export const metadata:Metadata={title:"Daily question",openGraph:{title:"One question. Every day. Kaya Mo ’To.",images:[{url:"https://kayamoto.vercel.app/daily/opengraph-image",width:1200,height:630}]}};
export default function Page(){return <div className="page"><h1><T text="Today’s review"/></h1><DailyQuestion/></div>;}
