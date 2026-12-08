import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Page not found",
  description: `That page is not on ${BRAND.domain}.`,
  robots: { index: false, follow: false },
  alternates: { canonical: BRAND.url },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-4xl text-[var(--brand-ink)]">Page not found</h1>
      <p className="mt-4 text-base text-[var(--brand-ink-soft)]">That page is not on {BRAND.domain}.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-12 items-center font-medium text-[var(--brand-teal-deep)] underline-offset-4 hover:underline"
      >
        Back to the tools
      </Link>
    </div>
  );
}
