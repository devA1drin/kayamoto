"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { mistakeIds } from "@/lib/quiz";
import { useHydrated, useStoredState } from "@/lib/store";
import styles from "./Sidebar.module.css";

interface NavItem {
  href: string;
  label: string;
  match?: (path: string) => boolean;
  count?: "review";
}

const groups: { label: string; items: NavItem[] }[] = [
  {
    label: "Study",
    items: [
      { href: "/", label: "Study desk", match: (p) => p === "/" },
      { href: "/tracks/cse-professional", label: "CSE Professional" },
      { href: "/tracks/cse-subprofessional", label: "CSE Subprofessional" },
      { href: "/tracks/dict", label: "DICT ICT Proficiency" },
    ],
  },
  {
    label: "Practice",
    items: [
      { href: "/practice", label: "New practice set", match: (p) => p === "/practice" || p.startsWith("/session") },
      { href: "/mock", label: "Full-length CSE mock" },
      { href: "/bank", label: "Question bank" },
      { href: "/review", label: "Review", count: "review" },
      { href: "/history", label: "History" },
    ],
  },
  {
    label: "DICT hands-on",
    items: [{ href: "/hands-on", label: "Exercises" }],
  },
  {
    label: "Reference",
    items: [
      { href: "/sources", label: "Sources and formats" },
      { href: "/about", label: "About and your data" },
    ],
  },
];

function isActive(item: NavItem, path: string) {
  if (item.match) return item.match(path);
  return path === item.href || path.startsWith(item.href + "/");
}

/** Reads the current path; must render inside <Suspense> because dynamic routes resolve it at runtime. */
export default function Sidebar() {
  return <SidebarView pathname={usePathname()} />;
}

/** Same sidebar without an active item — used as the Suspense fallback. */
export function SidebarFallback() {
  return <SidebarView pathname="" />;
}

function SidebarView({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);
  const state = useStoredState();
  const hydrated = useHydrated();
  const mistakes = useMemo(() => mistakeIds(state.sessions).length, [state.sessions]);
  const reviewCount = hydrated ? new Set(state.bookmarks).size + mistakes : 0;

  // Close the mobile menu after navigating (adjusting state during render, not in an effect).
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const brand = (
    <Link href="/" className={styles.brand}>
      <span className={styles.wordmark}>
        Civil<span className={styles.amp}>&amp;</span>Code
      </span>
      <span className={styles.tagline}>CSE and DICT reviewer</span>
    </Link>
  );

  return (
    <>
      <div className={styles.topbar}>
        {brand}
        <button
          type="button"
          className={`btn btn--quiet btn--small ${styles.menuButton}`}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <aside id="site-nav" className={`${styles.sidebar} ${open ? styles.open : ""}`} aria-label="Site">
        {brand}
        <nav className={styles.nav}>
          {groups.map((g) => (
            <div key={g.label} className={styles.group}>
              <div className={styles.groupLabel}>{g.label}</div>
              {g.items.map((item) => {
                const active = isActive(item, pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`${styles.link} ${active ? styles.active : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{item.label}</span>
                    {item.count === "review" && reviewCount > 0 ? (
                      <span className={styles.count} aria-label={`${reviewCount} items`}>
                        {reviewCount}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <p className={styles.foot}>
          Independent study aid. Not affiliated with CSC or DICT.
        </p>
      </aside>
    </>
  );
}
