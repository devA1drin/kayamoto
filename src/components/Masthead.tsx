"use client";
import { T } from "@/components/features/LanguageProvider";
import { LanguageControls } from "./features/LanguageProvider";
import DisplayControls from "./features/DisplayControls";
import { useAccount } from "./account/AccountProvider";
import { getSupabase } from "@/lib/supabase";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { mistakeIds } from "@/lib/quiz";
import { useHydrated, useStoredState } from "@/lib/store";
import styles from "./Masthead.module.css";

interface NavItem {
  href: string;
  label: string;
  desc?: string;
  track?: string;
  match?: (path: string) => boolean;
}
interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const starts = (prefix: string) => (p: string) => p === prefix || p.startsWith(prefix + "/");

/** Five grouped sections replace the flat list of ~20 links. Order is also the DOM order used by tests. */
const groups: NavGroup[] = [
  {
    id: "study",
    label: "Study",
    items: [
      { href: "/", label: "Study desk", desc: "Your starting point for all three exams", match: (p) => p === "/" },
      { href: "/practice", label: "New set", desc: "Short practice with explanations", match: (p) => p === "/practice" || p.startsWith("/session") || starts("/drill")(p) },
      { href: "/mock", label: "Full mock", desc: "Timed, full-length exam simulation" },
      { href: "/daily", label: "Daily question", desc: "One question a day, with a streak" },
      { href: "/bank", label: "Question bank", desc: "Browse every practice item" },
      { href: "/review", label: "Review", desc: "Mistakes, bookmarks and spaced review", match: starts("/review") },
      { href: "/history", label: "History", desc: "Past sets and mock results" },
    ],
  },
  {
    id: "tracks",
    label: "Tracks",
    items: [
      { href: "/tracks/cse-professional", label: "Professional", desc: "CSE Professional: verbal, numerical, analytical, general information", track: "cse-pro" },
      { href: "/tracks/cse-subprofessional", label: "Subprofessional", desc: "CSE Subprofessional: adds clerical ability", track: "cse-sub" },
      { href: "/tracks/dict", label: "DICT", desc: "DICT ICT Proficiency: written diagnostic and hands-on", track: "dict" },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    items: [
      { href: "/hands-on", label: "Hands-on", desc: "DICT coding briefs with the practice IDE", match: starts("/hands-on") },
      { href: "/analytics", label: "Analytics", desc: "Accuracy by subject and trend over time" },
      { href: "/notes", label: "My notes", desc: "Lesson notes and highlights" },
      { href: "/print", label: "Print packs", desc: "One-page printable reviewer sheets", match: starts("/print") },
      { href: "/glossary", label: "Glossary", desc: "English and Filipino study terms" },
    ],
  },
  {
    id: "community",
    label: "Community",
    items: [
      { href: "/rooms", label: "Study rooms", desc: "Take the same mock together with friends", match: starts("/rooms") },
      { href: "/leaderboard", label: "Organization leaderboard", desc: "Opt-in weekly practice by school or group" },
    ],
  },
  {
    id: "resources",
    label: "Resources",
    items: [
      { href: "/news", label: "News", desc: "Official CSC and DICT exam notices" },
      { href: "/exam-day", label: "Exam-day checklist", desc: "What to bring and when to arrive" },
      { href: "/sources", label: "Sources", desc: "Where every exam fact was checked" },
      { href: "/about", label: "About", desc: "What this independent reviewer is" },
    ],
  },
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

function Chevron() {
  return (
    <svg className={styles.chev} width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MastheadView({ pathname }: { pathname: string }) {
  const { user, username } = useAccount();
  const router = useRouter();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [drawerSection, setDrawerSection] = useState<string | null>(null);
  const [userMenu, setUserMenu] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const userButton = useRef<HTMLButtonElement>(null);
  const groupButtons = useRef<Record<string, HTMLButtonElement | null>>({});
  const drawerRef = useRef<HTMLDivElement>(null);
  const [openedAt, setOpenedAt] = useState(pathname);
  const hydrated = useHydrated();
  const state = useStoredState();
  const reviewCount = hydrated ? new Set(state.bookmarks).size + mistakeIds(state.sessions).length : 0;

  // Close every menu after navigating (adjusting state during render, not in an effect).
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    if (openGroup) setOpenGroup(null);
    if (drawer) setDrawer(false);
    if (userMenu) setUserMenu(false);
  }

  const activeGroup = groups.find((g) => g.items.some((i) => isActive(i, pathname)))?.id
    ?? (pathname.startsWith("/learn") ? "tracks" : null);

  // Escape and click-outside close whichever menu is open.
  useEffect(() => {
    if (!openGroup && !drawer && !userMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (openGroup) { groupButtons.current[openGroup]?.focus(); setOpenGroup(null); }
      if (userMenu) { userButton.current?.focus(); setUserMenu(false); }
      if (drawer) { setDrawer(false); menuButton.current?.focus(); }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      const el = t instanceof Element ? t : null;
      // A click anywhere outside the open panel (including other header controls such as Display) closes it.
      if (openGroup && !el?.closest(`#nav-${openGroup}`) && !groupButtons.current[openGroup]?.contains(t)) setOpenGroup(null);
      if (userMenu && !el?.closest("#user-menu") && !userButton.current?.contains(t)) setUserMenu(false);
      if (drawer && drawerRef.current && !drawerRef.current.contains(t) && !menuButton.current?.contains(t)) {
        setDrawer(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openGroup, drawer, userMenu]);

  // Lock page scroll while the mobile drawer is open.
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [drawer]);

  // Open the section that contains the current page when the drawer opens.
  const toggleDrawer = () => {
    setDrawer((v) => {
      if (!v) setDrawerSection(activeGroup);
      return !v;
    });
  };

  const onGroupKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: string) => {
    const ids = groups.map((g) => g.id);
    const idx = ids.indexOf(id);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpenGroup(id);
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`#nav-${id} a` )?.focus());
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = ids[(idx + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
      groupButtons.current[next]?.focus();
      if (openGroup) setOpenGroup(next);
    }
  };

  const onPanelKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const links = [...e.currentTarget.querySelectorAll<HTMLElement>("a")];
    const i = links.indexOf(document.activeElement as HTMLElement);
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? links.length - 1 : (i + (e.key === "ArrowDown" ? 1 : links.length - 1)) % links.length;
    links[next]?.focus();
  };

  const openDisplay = () => {
    setUserMenu(false);
    const btn = headerRef.current?.querySelector<HTMLButtonElement>(".display-toggle");
    btn?.click();
    btn?.focus();
  };

  const signOut = async () => {
    setUserMenu(false);
    setDrawer(false);
    try { await getSupabase()?.auth.signOut(); } catch { /* Account page reports sign-out errors. */ }
    router.push("/");
    router.refresh();
  };

  const handle = username ?? "account";
  const initial = (username ?? "A").slice(0, 1).toUpperCase();

  const itemLink = (item: NavItem, mobile: boolean) => {
    const active = isActive(item, pathname);
    return (
      <li key={item.href} data-track={item.track}>
        <Link
          href={item.href}
          className={`${styles.item} ${item.track ? styles.itemTrack : ""} ${active ? styles.itemOn : ""}`}
          aria-current={active ? "page" : undefined}
          onClick={() => { setOpenGroup(null); if (mobile) setDrawer(false); }}
        >
          <span className={styles.itemLabel}>
            <T text={item.label}/>
            {item.href === "/review" && reviewCount > 0 ? (
              <span className={styles.count}>
                <span className="visually-hidden"><T text=", "/></span>
                {reviewCount}
                <span className="visually-hidden"><T text=" items"/></span>
              </span>
            ) : null}
          </span>
          {item.desc ? <span className={styles.itemDesc}><T text={item.desc}/></span> : null}
        </Link>
      </li>
    );
  };

  return (
    <header className={styles.mast} ref={headerRef}>
      <div className={`${styles.inner} ${styles.bar}`}>
        <Link href="/" className={styles.brand} aria-label="Kaya Mo ’To — Study desk">
          <span className={styles.wordmark}><T text=" Kaya Mo"/><T text={" "}/><span className={styles.contraction}><T text="’To"/></span></span>
        </Link>

        <nav id="site-nav" aria-label="Site" className={styles.nav}>
          <ul className={styles.groups}>
            {groups.map((g) => {
              const open = openGroup === g.id;
              const current = activeGroup === g.id;
              return (
                <li key={g.id} className={styles.group}>
                  <button
                    ref={(el) => { groupButtons.current[g.id] = el; }}
                    type="button"
                    className={`${styles.groupBtn} ${current ? styles.groupOn : ""} ${open ? styles.groupOpen : ""}`}
                    aria-expanded={open}
                    aria-controls={`nav-${g.id}`}
                    data-active={current ? "true" : undefined}
                    onClick={() => { setUserMenu(false); setOpenGroup(open ? null : g.id); }}
                    onKeyDown={(e) => onGroupKey(e, g.id)}
                  >
                    <T text={g.label}/>
                    <Chevron />
                  </button>
                  <ul id={`nav-${g.id}`} className={`${styles.panel} ${g.id === "tracks" ? styles.panelWide : ""}`} hidden={!open} onKeyDown={onPanelKey}>
                    {g.items.map((item) => itemLink(item, false))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <div className={`strip-controls ${styles.prefs}`}>
            <DisplayControls />
            <LanguageControls />
          </div>
          {user ? (
            <div className={styles.user}>
              <button
                ref={userButton}
                type="button"
                className={styles.userBtn}
                aria-expanded={userMenu}
                aria-controls="user-menu"
                aria-label={`@${handle}`}
                onClick={() => { setOpenGroup(null); setUserMenu((v) => !v); }}
              >
                <span className={styles.avatar} aria-hidden="true">{initial}</span>
                <span className={styles.userName}>@{handle}</span>
                <Chevron />
              </button>
              <div id="user-menu" className={styles.userPanel} hidden={!userMenu}>
                <p className={styles.userHead}><T text="Signed in as"/> <strong>@{handle}</strong></p>
                <Link href="/account" className={styles.userItem} onClick={() => setUserMenu(false)}><T text="Account"/></Link>
                <button type="button" className={styles.userItem} onClick={openDisplay}><T text="Display settings"/></button>
                <div className={styles.userLang}><span><T text="Language"/></span><LanguageControls /></div>
                <button type="button" className={`${styles.userItem} ${styles.userOut}`} onClick={signOut}><T text="Sign out"/></button>
              </div>
            </div>
          ) : (
            <Link href="/account" className={`btn btn--primary btn--small ${styles.cta}`}><T text="Sign in"/></Link>
          )}
          <button
            ref={menuButton}
            type="button"
            className={styles.menuButton}
            aria-expanded={drawer}
            aria-controls="site-drawer"
            aria-label={drawer ? "Close menu" : "Open menu"}
            onClick={toggleDrawer}
          >
            <span className={`${styles.burger} ${drawer ? styles.burgerOpen : ""}`} aria-hidden="true"><i /><i /><i /></span>
          </button>
        </div>
      </div>

      {hydrated ? createPortal(<>
        {drawer ? <div className={styles.scrim} onClick={() => setDrawer(false)} aria-hidden="true" /> : null}
        <div
          id="site-drawer"
          ref={drawerRef}
          className={styles.drawer}
          hidden={!drawer}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
        >
          <nav aria-label="Site sections" className={styles.drawerNav}>
            {groups.map((g) => {
              const open = drawerSection === g.id;
              const current = activeGroup === g.id;
              return (
                <section key={g.id} className={styles.drawerGroup}>
                  <button
                    type="button"
                    className={`${styles.drawerHead} ${current ? styles.groupOn : ""}`}
                    aria-expanded={open}
                    aria-controls={`drawer-${g.id}`}
                    onClick={() => setDrawerSection(open ? null : g.id)}
                  >
                    <T text={g.label}/>
                    <Chevron />
                  </button>
                  <ul id={`drawer-${g.id}`} className={styles.drawerList} hidden={!open}>
                    {g.items.map((item) => itemLink(item, true))}
                  </ul>
                </section>
              );
            })}
          </nav>
          <div className={styles.drawerFoot}>
            <div className={styles.drawerPrefs}>
              <span className={styles.drawerPrefLabel}><T text="Language"/></span>
              <LanguageControls />
            </div>
            {user ? (
              <div className={styles.drawerAccount}>
                <Link href="/account" className="btn" onClick={() => setDrawer(false)}><T text="Account"/> · @{handle}</Link>
                <button type="button" className="btn btn--quiet" onClick={signOut}><T text="Sign out"/></button>
              </div>
            ) : (
              <Link href="/account" className="btn btn--primary" onClick={() => setDrawer(false)}><T text="Sign in"/></Link>
            )}
            <p className={styles.drawerNote}><T text="Independent reviewer · not a CSC or DICT publication"/></p>
          </div>
        </div>
      </>, document.body) : null}
    </header>
  );
}
