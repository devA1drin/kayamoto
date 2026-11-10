import type { Metadata } from "next";
import AccountPanel from "@/components/account/AccountPanel";
export const metadata: Metadata = { title: "Your study account" };
export default function AccountPage() {
  return <article className="page"><header className="page-head"><p className="eyebrow">Personal study file · account / guest</p><h1>Your study account</h1><p className="lede">Keep your attempts and hands-on drafts together. Guest mode stays available.</p></header><AccountPanel /></article>;
}
