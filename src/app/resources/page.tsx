import type { Metadata } from "next";
import Image from "next/image";
import {
  MEDICARE_GOV_RESOURCES,
  MEDICARE_GOV_RESOURCES_PAGE as PAGE,
} from "@/lib/medicare/resources";
import { TPMO_TEXT } from "@/lib/medicare/tpmo";
import { btnAmber } from "@/lib/visual";

const ENROLL_INFOGRAPHIC = {
  src: "/brand/how-to-enroll-in-medicare.webp",
  alt: "How to enroll in Medicare: 7 steps from your first enrollment window to free help.",
  pdfHref: "/downloads/how-to-enroll-in-medicare.pdf",
  pdfLabel: "Download the printable version (PDF)",
} as const;

function ResourceCard({
  resource,
  index,
}: {
  resource: (typeof MEDICARE_GOV_RESOURCES)[number];
  index: number;
}) {
  return (
    <article className="rounded-[20px] border border-[var(--brand-line)] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(12,36,48,0.35)] sm:p-6">
      <h2 className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
        <a
          href={resource.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--brand-ink)] underline-offset-4 hover:text-[var(--brand-teal-deep)] hover:underline"
        >
          {index + 1}. {resource.title}
          <span className="sr-only">, opens in a new tab</span>
        </a>
      </h2>
      <p className="mt-3 text-lg leading-relaxed text-[var(--brand-ink)]">{resource.intro}</p>
      {resource.agentHelp ? (
        <p className="mt-3 text-lg leading-relaxed text-[var(--brand-ink)]">
          {PAGE.counselingAgentLead}
          <a
            href={PAGE.counselingAgentPhoneHref}
            className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
          >
            {PAGE.counselingAgentPhoneDisplay}
          </a>
          {PAGE.counselingAgentTail}
        </p>
      ) : null}
    </article>
  );
}

export const metadata: Metadata = {
  title: PAGE.heading,
  description: PAGE.intro,
};

export default function ResourcesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-[family-name:var(--font-display)] text-4xl tracking-tight text-balance text-[var(--brand-ink)] sm:text-5xl">
        {PAGE.heading}
      </h1>
      <p className="mt-4 text-lg leading-relaxed text-[var(--brand-ink-soft)]">{PAGE.intro}</p>

      <ol className="mt-10 space-y-4">
        {MEDICARE_GOV_RESOURCES.slice(0, 4).map((resource, index) => (
          <li key={resource.href}>
            <ResourceCard resource={resource} index={index} />
          </li>
        ))}
      </ol>

      <figure className="mt-8">
        <Image
          src={ENROLL_INFOGRAPHIC.src}
          alt={ENROLL_INFOGRAPHIC.alt}
          width={1080}
          height={1920}
          sizes="(max-width: 767px) calc(100vw - 2rem), 720px"
          className="h-auto w-full rounded-[20px] border border-[var(--brand-line)] bg-white"
        />
        <figcaption className="mt-4">
          <a
            href={ENROLL_INFOGRAPHIC.pdfHref}
            className="font-medium text-[var(--brand-teal-deep)] underline underline-offset-4"
          >
            {ENROLL_INFOGRAPHIC.pdfLabel}
          </a>
        </figcaption>
      </figure>

      <ol className="mt-8 space-y-4" start={5}>
        {MEDICARE_GOV_RESOURCES.slice(4).map((resource, index) => (
          <li key={resource.href}>
            <ResourceCard resource={resource} index={index + 4} />
          </li>
        ))}
      </ol>

      <section className="mt-12" aria-labelledby="questions-heading">
        <h2
          id="questions-heading"
          className="font-[family-name:var(--font-display)] text-3xl text-[var(--brand-ink)]"
        >
          {PAGE.questionsHeading}
        </h2>
        <p className="mt-5">
          <a
            href={PAGE.ctaHref}
            target="_blank"
            rel="noopener noreferrer"
            className={btnAmber}
          >
            {PAGE.ctaLabel}
            <span className="sr-only">, opens in a new tab</span>
          </a>
        </p>
        <p className="mt-4 text-lg leading-relaxed text-[var(--brand-ink)]">{PAGE.phoneLine}</p>
      </section>

      <section className="mt-12 space-y-4 border-t border-[var(--brand-line)] pt-8" aria-labelledby="disclaimer-heading">
        <h2
          id="disclaimer-heading"
          className="font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]"
        >
          {PAGE.disclaimerHeading}
        </h2>
        <p className="text-base leading-relaxed text-[var(--brand-ink)]">{PAGE.notAffiliated}</p>
        <p className="whitespace-pre-line text-base leading-relaxed text-[var(--brand-ink)]">{TPMO_TEXT}</p>
      </section>
    </div>
  );
}
