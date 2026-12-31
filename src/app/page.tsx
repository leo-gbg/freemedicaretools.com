import Image from "next/image";
import Link from "next/link";
import { ConsultCta } from "@/components/consult-cta";
import { DeadlineCard } from "@/components/deadline-card";
import { getTool } from "@/lib/medicare/tools";
import { LICENSED_STATES } from "@/lib/licensed-states";
import { ENROLLED_SLUGS, TURNING_SLUGS } from "@/lib/visual";

const TURNING = TURNING_SLUGS.map((slug) => getTool(slug)!);
const ENROLLED = ENROLLED_SLUGS.map((slug) => getTool(slug)!);
const WORKSHEET = getTool("client-worksheet")!;

const YOU_GET: Record<string, string> = {
  "iep-timeline": "your 7-month window with exact dates",
  "working-past-65": "whether your job coverage lets you wait",
  "path-quiz": "how Original Medicare plus Medigap and Medicare Advantage differ",
  "penalty-estimator": "one year of the late penalty in dollars",
  "period-finder": "what you are allowed to change today",
  "aep-checklist": "a re-shop list for Oct 15–Dec 7",
  "irmaa-checker": "whether your income raises your premium",
  "med-supp-compare": "Plans G, N, and F side by side",
};

export default function HomePage() {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 pt-10 pb-8 sm:px-6 sm:pt-16">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-12">
          <div>
            <p className="text-sm font-medium tracking-[0.16em] text-[var(--brand-teal-deep)] uppercase">
              Free · No account · Plain English
            </p>
            <h1 className="mt-3 max-w-3xl font-[family-name:var(--font-display)] text-[2.625rem] leading-[1.05] tracking-tight text-balance text-[var(--brand-ink)] sm:text-[4.25rem]">
              Know your Medicare enrollment dates.
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[var(--brand-ink-soft)]">
              Plain-English tools for people turning 65 and for anyone re-shopping during AEP or
              OEP. Find your window, see your penalty in dollars, and talk to a licensed agent only
              if you want to.
            </p>
            <p className="mt-6 text-sm font-medium tracking-[0.12em] text-[var(--brand-text-3)] uppercase">
              Start with your situation
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <a
                href="#turning-65"
                className="inline-flex min-h-14 flex-col items-start justify-center rounded-xl bg-[var(--brand-ink)] px-5 py-3 text-left text-base font-medium text-white hover:bg-[#163544]"
              >
                <span>I&apos;m turning 65</span>
                <span className="text-sm font-normal text-white/75">Windows, penalties, first choices</span>
              </a>
              <a
                href="#already-on-medicare"
                className="inline-flex min-h-14 flex-col items-start justify-center rounded-xl border border-[var(--brand-input)] bg-white px-5 py-3 text-left text-base font-medium text-[var(--brand-ink)]"
              >
                <span>I&apos;m already on Medicare</span>
                <span className="text-sm font-normal text-[var(--brand-text-3)]">
                  Re-shop, IRMAA, Medigap letters
                </span>
              </a>
            </div>
          </div>
          <DeadlineCard />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 className="max-w-3xl font-[family-name:var(--font-display)] text-3xl text-balance text-[var(--brand-ink)] sm:text-4xl">
          Nine tools. Each one answers a single question.
        </h2>
        <p className="mt-3 max-w-2xl text-lg text-[var(--brand-ink-soft)]">
          Pick the question you have. You&apos;ll get a clear answer with your own dates and dollar
          amounts, not a wall of rules.
        </p>

        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          <ToolColumn id="turning-65" n={1} title="Turning 65" tools={TURNING} tone="teal" />
          <ToolColumn
            id="already-on-medicare"
            n={2}
            title="Already on Medicare"
            tools={ENROLLED}
            tone="amber"
          />
        </div>

        <Link
          href={`/tools/${WORKSHEET.slug}`}
          className="mt-6 flex items-center justify-between gap-4 rounded-[20px] border border-[var(--brand-line)] bg-white p-5 shadow-[0_16px_40px_-28px_rgba(12,36,48,0.4)] transition-colors hover:border-[var(--brand-teal)]"
        >
          <span>
            <span className="block text-sm font-medium tracking-[0.14em] text-[var(--brand-teal-deep)] uppercase">
              Optional worksheet
            </span>
            <span className="mt-1 block font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
              {WORKSHEET.title}
            </span>
            <span className="mt-1 block text-base text-[var(--brand-ink-soft)]">
              Your doctors, prescriptions, and contact details on one page. A consult is optional.
            </span>
          </span>
          <span className="shrink-0 text-base font-medium text-[var(--brand-teal-deep)]">
            Fill it out →
          </span>
        </Link>
      </section>

      <section id="who" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-6 sm:px-6">
        <div className="rounded-[24px] border border-[var(--brand-line)] bg-white px-6 py-10 sm:px-10 sm:py-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:gap-10">
            <Image
              src="/brand/leo-adaoag-headshot.webp"
              alt="Leo Adaoag, MBA, RSSA®, Founder and licensed insurance broker at Guardian Benefits Group"
              width={648}
              height={864}
              sizes="(max-width: 767px) 176px, 208px"
              className="mx-auto h-auto w-44 shrink-0 rounded-[20px] object-contain md:mx-0 md:w-52"
            />
            <div className="min-w-0 flex-1 text-left">
              <p className="text-sm font-medium tracking-[0.14em] text-[var(--brand-teal-deep)] uppercase">
                Who built these tools
              </p>
              <figure className="mt-6">
                <span
                  aria-hidden
                  className="block h-12 font-[family-name:var(--font-display)] text-[6rem] leading-[0.9] text-[var(--brand-amber)] select-none sm:h-14 sm:text-[7rem]"
                >
                  &ldquo;
                </span>
                <blockquote className="font-[family-name:var(--font-display)] text-[1.75rem] leading-snug text-balance text-[var(--brand-ink)] italic sm:text-[2.5rem] sm:leading-[1.2]">
                  <p>
                    Medicare shouldn&apos;t take a meeting to understand. Start with the tools, and
                    reach out if you want help with the next step.
                  </p>
                </blockquote>
                <figcaption className="mt-6 text-base text-[var(--brand-ink-soft)]">
                  <span
                    aria-hidden
                    className="mb-4 block h-px w-12 bg-[var(--brand-amber)]"
                  />
                  <span className="block font-medium text-[var(--brand-ink)] sm:inline">
                    Leo Adaoag, MBA, RSSA®, NPN 21173691, 702-627-2605 (TTY 711)
                  </span>
                  <span aria-hidden className="hidden sm:inline">
                    {" · "}
                  </span>
                  <span className="block sm:inline">Licensed insurance agent</span>
                  <span aria-hidden className="hidden sm:inline">
                    {" · "}
                  </span>
                  <span className="block sm:inline">Guardian Benefits Group</span>
                  <span aria-hidden className="hidden sm:inline">
                    {" · "}
                  </span>
                  <span className="block sm:inline">{LICENSED_STATES}</span>
                </figcaption>
              </figure>
              <ul className="mt-6 flex flex-wrap justify-start gap-2">
                <li className="rounded-full bg-[var(--brand-teal-tint)] px-3 py-2 text-sm text-[var(--brand-teal-deep)]">
                  Educational only, no plan sign-ups on this site
                </li>
                <li className="rounded-full bg-[var(--brand-amber-tint)] px-3 py-2 text-sm text-[var(--brand-amber-text)]">
                  No account, no email needed.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ConsultCta label="Request a free consult by email" />
      </section>
    </div>
  );
}

function ToolColumn({
  id,
  n,
  title,
  tools,
  tone,
}: {
  id: string;
  n: number;
  title: string;
  tools: { slug: string; shortTitle: string; blurb: string }[];
  tone: "teal" | "amber";
}) {
  return (
    <div id={id} className="scroll-mt-24">
      <h3 className="flex items-center gap-3 font-[family-name:var(--font-display)] text-2xl text-[var(--brand-ink)]">
        <span
          className={`inline-flex size-8 items-center justify-center rounded-full text-base ${
            tone === "teal"
              ? "bg-[var(--brand-ink)] text-white"
              : "bg-[var(--brand-amber)] text-[var(--brand-ink)]"
          }`}
        >
          {n}
        </span>
        {title}
      </h3>
      <ul className="mt-4 space-y-3">
        {tools.map((tool) => (
          <li key={tool.slug}>
            <Link
              href={`/tools/${tool.slug}`}
              className="flex items-center gap-4 rounded-[20px] border border-[var(--brand-line)] bg-white p-4 shadow-[0_16px_40px_-28px_rgba(12,36,48,0.35)] transition-colors hover:border-[var(--brand-teal)]"
            >
              <IconTile tone={tone} slug={tool.slug} />
              <span className="min-w-0 flex-1">
                <span className="block font-[family-name:var(--font-display)] text-xl text-[var(--brand-ink)]">
                  {tool.shortTitle}
                </span>
                <span className="mt-1 block text-base text-[var(--brand-ink-soft)]">
                  You get: {YOU_GET[tool.slug] ?? tool.blurb}
                </span>
              </span>
              <Chevron />
            </Link>
          </li>
        ))}
        {id === "turning-65" && (
          <li>
            <Link
              href="/classes"
              className="flex items-center gap-4 rounded-[20px] border border-[var(--brand-line)] bg-white p-4 shadow-[0_16px_40px_-28px_rgba(12,36,48,0.35)] transition-colors hover:border-[var(--brand-teal)]"
            >
              <IconTile tone={tone} slug="classes" />
              <span className="min-w-0 flex-1">
                <span className="block font-[family-name:var(--font-display)] text-xl text-[var(--brand-ink)]">
                  Join a free Medicare 101 class
                </span>
                <span className="mt-1 block text-base text-[var(--brand-ink-soft)]">
                  You get: an educational class on Google Meet. No plans are sold.
                </span>
              </span>
              <Chevron />
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}

function IconTile({ tone, slug }: { tone: "teal" | "amber"; slug: string }) {
  const bg = tone === "teal" ? "bg-[var(--brand-teal-tint)] text-[var(--brand-teal-deep)]" : "bg-[var(--brand-amber-tint)] text-[var(--brand-amber-text)]";
  return (
    <span className={`inline-flex size-12 shrink-0 items-center justify-center rounded-2xl ${bg}`} aria-hidden>
      <ToolGlyph slug={slug} />
    </span>
  );
}

function ToolGlyph({ slug }: { slug: string }) {
  const common = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8 };
  if (slug === "iep-timeline" || slug === "classes") {
    return (
      <svg {...common}>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </svg>
    );
  }
  if (slug === "working-past-65") {
    return (
      <svg {...common}>
        <rect x="3" y="8" width="18" height="12" rx="2" />
        <path d="M8 8V6a4 4 0 0 1 8 0v2" />
      </svg>
    );
  }
  if (slug === "path-quiz") {
    return (
      <svg {...common}>
        <path d="M4 16h6M14 16h6M7 16V8M17 16V6" />
      </svg>
    );
  }
  if (slug === "penalty-estimator") {
    return (
      <svg {...common}>
        <path d="M5 19V9M12 19V5M19 19v-7" />
      </svg>
    );
  }
  if (slug === "period-finder") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v5l3 2" />
      </svg>
    );
  }
  if (slug === "aep-checklist") {
    return (
      <svg {...common}>
        <path d="M8 7h11M8 12h11M8 17h11M4 7h.01M4 12h.01M4 17h.01" />
      </svg>
    );
  }
  if (slug === "irmaa-checker") {
    return (
      <svg {...common}>
        <path d="M4 18h16M6 18V10M12 18V6M18 18v-5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden className="shrink-0 text-[var(--brand-text-3)]">
      <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
