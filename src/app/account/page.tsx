import { Suspense } from "react";

import { T } from "@/components/features/LanguageProvider";
import type { Metadata } from "next";
import AccountPanel from "@/components/account/AccountPanel";
export const metadata: Metadata = { title: "Your study account" };
export default function AccountPage() {
  return <article className="page"><header className="page-head"><p className="eyebrow"><T text="Personal study file · account"/></p><h1><T text="Your study account"/></h1><p className="lede"><T text="Sign up or sign in before taking an exam. Lessons and guides are open to everyone."/></p></header><Suspense fallback={<p>Loading your account…</p>}><AccountPanel /></Suspense></article>;
}
