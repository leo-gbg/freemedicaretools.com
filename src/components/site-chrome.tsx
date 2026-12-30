"use client";

import Link from "next/link";
import { useState } from "react";
import { OfficialSourceNote } from "@/components/official-source";
import { PoweredBy } from "@/components/powered-by";
import { Wordmark } from "@/components/wordmark";
import { BRAND } from "@/lib/brand";
import { BROKERAGE_FOOTER_LINE } from "@/lib/licensed-states";
import { TPMO_TEXT } from "@/lib/medicare/tpmo";
import { btnAmber, consultMailto } from "@/lib/visual";

const LINKS = [
  { href: "/tools", label: "Tools" },
  { href: "/classes", label: "Classes" },
  { href: "/glossary", label: "Glossary" },
  { href: "/resources", label: "Resources" },
  { href: "/#who", label: "Who we are" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const mailto = consultMailto();

  return (
    <header className="relative z-20 border-b border-[var(--brand-line)] bg-[var(--brand-paper)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="min-w-0 shrink" onClick={() => setOpen(false)}>
          <Wordmark className="h-9 sm:h-11" />
        </Link>

        <nav className="hidden items-center gap-5 md:flex" aria-label="Primary">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-base text-[var(--brand-ink-soft)] transition-colors hover:text-[var(--brand-ink)]"
            >
              {link.label}
            </Link>
          ))}
          <a href={mailto} className={btnAmber}>
            Request a free consult
          </a>
        </nav>

        <button
          type="button"
          className="inline-flex size-12 items-center justify-center rounded-xl border border-[var(--brand-input)] bg-white text-[var(--brand-ink)] md:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Close" : "Menu"}</span>
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
            {open ? (
              <path d="M5 5l12 12M17 5L5 17" stroke="currentColor" strokeWidth="2" />
            ) : (
              <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" />
            )}
          </svg>
        </button>
      </div>

      {open && (
        <nav
          id="site-menu"
          className="border-t border-[var(--brand-line)] bg-white px-4 py-3 md:hidden"
          aria-label="Mobile"
        >
          <ul className="flex flex-col">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="flex min-h-12 items-center text-base text-[var(--brand-ink)]"
                  onClick={() => setOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <a href={mailto} className={`${btnAmber} w-full`}>
                Request a free consult
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--brand-line)] bg-[var(--brand-paper)]">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 text-base text-[var(--brand-ink-soft)] md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <Wordmark className="h-8" />
          <p>
            © {new Date().getFullYear()} {BRAND.domain}
          </p>
          <p className="font-medium text-[var(--brand-ink)]">
            <PoweredBy linkClassName="font-medium text-[var(--brand-ink)] hover:text-[var(--brand-teal-deep)]" />
          </p>
          <p>{BROKERAGE_FOOTER_LINE}</p>
          <p>This site is educational and does not sign you up for a plan.</p>
          <OfficialSourceNote />
        </div>
        <div className="max-w-md md:text-right">
          <p>
            Not affiliated with or endorsed by the U.S. government or the federal Medicare program.
            Not legal, tax, or official benefits advice.
          </p>
          <nav aria-label="Footer" className="mt-2">
            <ul className="flex flex-wrap gap-x-6 md:justify-end">
              <li>
                <Link
                  href="/classes"
                  className="inline-flex min-h-12 items-center font-medium text-[var(--brand-ink)] underline-offset-4 hover:text-[var(--brand-teal-deep)] hover:underline"
                >
                  Classes
                </Link>
              </li>
              <li>
                <Link
                  href="/resources"
                  className="inline-flex min-h-12 items-center font-medium text-[var(--brand-ink)] underline-offset-4 hover:text-[var(--brand-teal-deep)] hover:underline"
                >
                  Resources
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-12 items-center font-medium text-[var(--brand-ink)] underline-offset-4 hover:text-[var(--brand-teal-deep)] hover:underline"
                >
                  Privacy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex min-h-12 items-center font-medium text-[var(--brand-ink)] underline-offset-4 hover:text-[var(--brand-teal-deep)] hover:underline"
                >
                  Terms
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </div>
      <div className="mt-6 border-t border-[var(--brand-line)] pt-6">
        <p className="whitespace-pre-line text-base leading-relaxed text-[var(--brand-ink)]">{TPMO_TEXT}</p>
      </div>
      </div>
    </footer>
  );
}
