import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Source_Serif_4 } from "next/font/google";
import { Suspense } from "react";
import Sidebar, { SidebarFallback } from "@/components/Sidebar";
import "./globals.css";

const serif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
  display: "swap",
  weight: ["400", "600"],
});
const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  variable: "--font-plex-sans",
  display: "swap",
  weight: ["400", "500", "600"],
});
const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "Civil & Code — CSE and DICT reviewer",
    template: "%s · Civil & Code",
  },
  description:
    "An independent reviewer for the Civil Service Examination (Professional and Subprofessional) and the DICT ICT Proficiency examination. Source-checked coverage, original practice items, and hands-on exercises.",
};

export const viewport: Viewport = {
  themeColor: "#f5f2ea",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div className="shell">
          <Suspense fallback={<SidebarFallback />}>
            <Sidebar />
          </Suspense>
          <main id="main" className="main" tabIndex={-1}>
            {children}
            <footer className="site-footer">
              <p>
                Civil &amp; Code is an independent study aid. It is not affiliated with or endorsed by the
                Civil Service Commission or the Department of Information and Communications Technology.
                Practice items are original and are not actual examination questions.
              </p>
              <p>Progress is stored only in this browser. Nothing is sent to a server.</p>
            </footer>
          </main>
        </div>
      </body>
    </html>
  );
}
