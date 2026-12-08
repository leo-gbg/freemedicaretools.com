import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Figtree, Newsreader } from "next/font/google";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BRAND } from "@/lib/brand";
import { LICENSED_STATES, LICENSED_STATES_SENTENCE, licensedStateCodes } from "@/lib/licensed-states";
import "./globals.css";

const display = Newsreader({
  variable: "--font-display",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const body = Figtree({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.url),
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s · ${BRAND.name}`,
  },
  description:
    `Free plain-English Medicare tools for enrollment dates and penalties. Powered by Guardian Benefits Group. ${LICENSED_STATES}.`,
  applicationName: BRAND.name,
  alternates: {
    canonical: "./",
  },
  openGraph: {
    type: "website",
    url: BRAND.url,
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      `Free plain-English Medicare tools for enrollment dates and penalties. Powered by Guardian Benefits Group. ${LICENSED_STATES}.`,
    images: [{ url: "/brand/wordmark.png", alt: BRAND.name }],
  },
  twitter: {
    card: "summary",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      `Free plain-English Medicare tools for enrollment dates and penalties. Powered by Guardian Benefits Group. ${LICENSED_STATES}.`,
    images: ["/brand/wordmark.png"],
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: BRAND.name,
  url: BRAND.url,
  email: BRAND.email,
  description:
    "Educational website with plain-English Medicare tools for enrollment dates and penalties. Not a government site.",
  parentOrganization: {
    "@type": "Organization",
    name: BRAND.poweredBy,
    url: BRAND.agencyUrl,
    telephone: "+1-702-627-2605",
    description: `An independent insurance brokerage. Insurance is offered through Leo Adaoag, a licensed insurance agent. ${LICENSED_STATES_SENTENCE}.`,
    areaServed: licensedStateCodes().map((code) => ({ "@type": "State", name: code })),
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-[family-name:var(--font-body)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationJsonLd).replaceAll("<", "\\u003c"),
          }}
        />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
