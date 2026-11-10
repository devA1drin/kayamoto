"use client";
import { T } from "@/components/features/LanguageProvider";

import { usePathname,useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAccount } from "./AccountProvider";
import { signInPath } from "@/lib/auth-paths";
export default function ClientAuthGuard({children}:{children:React.ReactNode}){const {user,ready}=useAccount();const path=usePathname();const router=useRouter();useEffect(()=>{if(ready&&!user)router.replace(signInPath(path));},[ready,user,path,router]);if(!ready||!user)return <p className="page" role="status"><T text="Sign up to start your exam. Checking your account…"/></p>;return children;}
