
import { T } from "@/components/features/LanguageProvider";
import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow"><T text="Not found"/></p>
        <h1><T text="There is no page at this address"/></h1>
        <p className="lede"><T text="The link may be outdated. Everything on the site is reachable from the study desk."/></p>
      </header>
      <div className="row">
        <Link className="btn" href="/"><T text=" Go to the study desk "/></Link>
        <Link className="btn btn--quiet" href="/bank"><T text=" Search the question bank "/></Link>
      </div>
    </div>
  );
}
