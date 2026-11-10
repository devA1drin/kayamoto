"use client";
import { T } from "@/components/features/LanguageProvider";

import { useEffect,useSyncExternalStore,useState } from "react";
import { useAccount } from "@/components/account/AccountProvider";
import Link from "next/link";
function subscribe(callback:()=>void){window.addEventListener("online",callback);window.addEventListener("offline",callback);return()=>{window.removeEventListener("online",callback);window.removeEventListener("offline",callback);};}
interface InstallPrompt extends Event{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>}
export default function OfflineStatus(){const online=useSyncExternalStore(subscribe,()=>navigator.onLine,()=>true);const {user,username}=useAccount();const [install,setInstall]=useState<InstallPrompt|null>(null);useEffect(()=>{if("serviceWorker"in navigator)void navigator.serviceWorker.register("/sw.js").catch(()=>{});const event=(e:Event)=>{e.preventDefault();setInstall(e as InstallPrompt);};window.addEventListener("beforeinstallprompt",event);return()=>window.removeEventListener("beforeinstallprompt",event);},[]);return <>{!online&&<div className="offline-banner" role="status"><T text="Offline review: saved lessons and question previews are available. Sign-in, new exams, daily answers, news and the code runner need a connection. Account changes stay queued locally and sync when you reconnect."/></div>}{user&&!username&&<div className="profile-banner"><Link href="/account"><T text="Your account is ready — choose your unique username once in Account."/></Link></div>}{install&&<button className="btn install-btn" onClick={async()=>{await install.prompt();setInstall(null);}}><T text="Install for offline review"/></button>}</>;}
