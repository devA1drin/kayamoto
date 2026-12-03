"use client";
import { T } from "@/components/features/LanguageProvider";


import { LanguageControls } from "./features/LanguageProvider";
import DisplayControls from "./features/DisplayControls";
import { useAccount } from "./account/AccountProvider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { mistakeIds } from "@/lib/quiz";
import { useHydrated, useStoredState } from "@/lib/store";
import styles from "./Masthead.module.css";

interface NavItem {
  href: string;
  label: string;
  match?: (path: string) => boolean;
}

/** Track tabs: the folder tabs along the bottom edge of the masthead. */
const trackTabs: (NavItem & { track?: string; code: string })[] = [
  { href: "/", label: "Study desk", code: "00", match: (p) => p === "/" },
  { href: "/tracks/cse-professional", label: "Professional", code: "CSE·P", track: "cse-pro" },
  { href: "/tracks/cse-subprofessional", label: "Subprofessional", code: "CSE·S", track: "cse-sub" },
  { href: "/tracks/dict", label: "DICT", code: "ICT", track: "dict" },
];

const tools: NavItem[] = [
  { href: "/practice", label: "New set", match: (p) => p === "/practice" || p.startsWith("/session") },
  { href: "/mock", label: "Full mock" },
  { href: "/bank", label: "Question bank" },
  { href: "/review", label: "Review" },
  { href: "/history", label: "History" },
  { href: "/analytics", label: "Analytics" },
  { href: "/rooms", label: "Study rooms" },
  { href: "/notes", label: "My notes" },
  { href: "/print", label: "Print packs" },
  { href: "/glossary", label: "Glossary" },
  { href: "/hands-on", label: "Hands-on" },
  { href: "/news", label: "News" },
  { href: "/daily", label: "Daily question" },
  { href: "/exam-day", label: "Exam-day checklist" },
  { href: "/leaderboard", label: "Organization leaderboard" },
  { href: "/sources", label: "Sources" },
  { href: "/about", label: "About" },
  { href: "/account", label: "Account" },
];

function isActive(item: NavItem, path: string) {
  if (item.match) return item.match(path);
  return path === item.href || path.startsWith(item.href + "/");
}

/** Reads the current path; must render inside <Suspense> because dynamic routes resolve it at runtime. */
export default function Masthead() {
  return <MastheadView pathname={usePathname()} />;
}

/** Same masthead without an active item — used as the Suspense fallback. */
export function MastheadFallback() {
  return <MastheadView pathname="" />;
}

function MastheadView({ pathname }: { pathname: string }) {
  const {user,username}=useAccount();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const [openedAt, setOpenedAt] = useState(pathname);
  const state = useStoredState();
  const hydrated = useHydrated();
  const reviewCount = hydrated ? new Set(state.bookmarks).size + mistakeIds(state.sessions).length : 0;

  // Close the mobile menu after navigating (adjusting state during render, not in an effect).
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={styles.mast}>
      <div className={styles.strip}>
        <div className={styles.inner}>
          <span className="control"><T text="Independent reviewer · not a CSC or DICT publication"/></span>
          <span className={`control ${styles.stripRight}`}><T text={user?`Signed in as @${username??"choose_username"}`:"Sign in to practice"}/></span>
          <div className="strip-controls"><DisplayControls/><LanguageControls/></div>
        </div>
      </div>
      <div className={styles.inner}>
        <div className={styles.top}>
          <Link href="/" className={styles.brand}>
            <span className={styles.wordmark}><T text=" Kaya Mo"/><T text={" "}/><span className={styles.contraction}><T text="’To"/></span>
            </span>
            <span className={styles.tagline}><T text="Reviewer for the Career Service and DICT ICT Proficiency exams"/></span>
          </Link>
          <button
            ref={menuButton}
            type="button"
            className={`btn btn--quiet btn--small ${styles.menuButton}`}
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <T text={open ? "Close" : "Menu"}/>
          </button>
        </div>
        <nav id="site-nav" aria-label="Site" className={`${styles.nav} ${open ? styles.open : ""}`}>
          <ul className={styles.tabs}>
            {trackTabs.map((t) => {
              const active = isActive(t, pathname);
              return (
                <li key={t.href} data-track={t.track}>
                  <Link
                    href={t.href}
                    onClick={() => setOpen(false)}
                    className={`${styles.tab} ${active ? styles.tabOn : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className={styles.tabCode} aria-hidden="true">
                      {t.code}
                    </span>
                    <T text={t.label}/>
                  </Link>
                </li>
              );
            })}
          </ul>
          <ul className={styles.tools}>
            {tools.map((t) => {
              const active = isActive(t, pathname);
              return (
                <li key={t.href}>
                  <Link
                    href={t.href}
                    onClick={() => setOpen(false)}
                    className={`${styles.tool} ${active ? styles.toolOn : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <T text={t.label}/>
                    {t.href === "/review" && reviewCount > 0 ? (
                      <span className={styles.count}>
                        <span className="visually-hidden"><T text=", "/></span>
                        {reviewCount}
                        <span className="visually-hidden"><T text=" items"/></span>
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
