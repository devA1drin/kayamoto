import { serverAccount } from "@/lib/server-auth";
export async function GET(){const account=await serverAccount();return Response.json({authenticated:!!account},{status:account?200:401,headers:{"Cache-Control":"private, no-store"}});}
