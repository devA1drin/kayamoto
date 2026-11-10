
import { T } from "@/components/features/LanguageProvider";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { serverAccount } from "@/lib/server-auth";
import { signInPath } from "@/lib/auth-paths";
import ClientAuthGuard from "./ClientAuthGuard";
async function Check({children,path}:{children:React.ReactNode;path:string}){const requestHeaders=await headers();const account=await serverAccount();if(!account)redirect(signInPath(requestHeaders.get("x-kaya-path")??path));return <ClientAuthGuard>{children}</ClientAuthGuard>;}
export default function ProtectedShell({children,path}:{children:React.ReactNode;path:string}){return <Suspense fallback={<div className="page"><p><T text="Checking your study account…"/></p></div>}><Check path={path}>{children}</Check></Suspense>;}
