
import { T } from "@/components/features/LanguageProvider";
import type { Metadata, Viewport } from "next";
import { Archivo, Atkinson_Hyperlegible, JetBrains_Mono, Literata } from "next/font/google";
import { PREFS_BOOT_SCRIPT } from "@/lib/prefs";
import { Suspense } from "react";
import SiteCounters, { SiteCountersProvider } from "@/components/SiteCounters";
import AccountProvider from "@/components/account/AccountProvider";
import LanguageProvider from "@/components/features/LanguageProvider";
import OfflineStatus from "@/components/features/OfflineStatus";
import Masthead, { MastheadFallback } from "@/components/Masthead";
import "./globals.css";

const display = Archivo({
  subsets: ["latin", "latin-ext"],
  variable: "--font-archivo",
  display: "swap",
  axes: ["wdth"],
});
const serif = Literata({
  subsets: ["latin", "latin-ext"],
  variable: "--font-literata",
  display: "swap",
  style: ["normal", "italic"],
});
const readable = Atkinson_Hyperlegible({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
  display: "swap",
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase:new URL("https://kayamoto.vercel.app"),
  applicationName: "Kaya Mo ’To",
  openGraph: {
    title: "Kaya Mo ’To — CSE and DICT reviewer",
    siteName: "Kaya Mo ’To",
    type: "website",
    description: "Independent CSE and DICT practice: study notes, mock exams and hands-on programming exercises.",
  },
  twitter: {
    card: "summary",
    title: "Kaya Mo ’To — CSE and DICT reviewer",
    description: "Independent CSE and DICT practice: study notes, mock exams and hands-on programming exercises.",
  },
  title: {
    default: "Kaya Mo ’To — CSE and DICT reviewer",
    template: "%s · Kaya Mo ’To",
  },
  description:
    "An independent reviewer for the Civil Service Examination (Professional and Subprofessional) and the DICT ICT Proficiency examination. Source-checked coverage, original practice items, and hands-on exercises.",
};

export const viewport: Viewport = {
  themeColor: "#e6ebf3",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${display.variable} ${serif.variable} ${mono.variable} ${readable.variable}`} data-theme="light" data-scheme="light" data-size="normal" data-spacing="normal" data-font="default" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFS_BOOT_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
        <SiteCountersProvider>
        <AccountProvider>
        <OfflineStatus/>
        <a className="skip-link" href="#main"><T text=" Skip to content "/></a>
        <div className="shell">
          <Suspense fallback={<MastheadFallback />}>
            <Masthead />
          </Suspense>
          <main id="main" className="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="site-footer">
            <div className="site-footer-inner">
              <div>
                <p className="control footer-disclaimer"><T text="Independent reviewer · not a CSC or DICT publication"/></p>
                <p>
                  <strong><T text="Kaya Mo ’To is an independent study aid."/></strong><T text=" It is not affiliated with or endorsed by the Civil Service Commission or the Department of Information and Communications Technology. Practice items are original and are not actual examination questions. "/></p>
                <p><T text="Sign in before taking practice or exams. Accounts sync private progress to Supabase; existing guest work can be merged after sign-up. Code runs send source to Judge0 only with your consent."/></p>
                <SiteCounters compact />
              </div>
              <p className="control"><T text=" Exam facts: see Sources for dates and links. Confirm current rules with CSC or DICT before exam day. "/></p>
            </div>
          </footer>
        </div>
        </AccountProvider>
        </SiteCountersProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
