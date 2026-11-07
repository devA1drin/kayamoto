import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <header className="page-head">
        <p className="eyebrow">Not found</p>
        <h1>There is no page at this address</h1>
        <p className="lede">The link may be outdated. Everything on the site is reachable from the study desk.</p>
      </header>
      <div className="row">
        <Link className="btn" href="/">
          Go to the study desk
        </Link>
        <Link className="btn btn--quiet" href="/bank">
          Search the question bank
        </Link>
      </div>
    </div>
  );
}
