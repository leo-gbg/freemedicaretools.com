# FreeMedicareTools.com

Educational Medicare navigation tools. Each tool answers one question in the browser. Nothing on this site signs a visitor up for a plan.

**Site:** [FreeMedicareTools.com](https://freemedicaretools.com)  
**Powered by:** [Guardian Benefits Group](https://guardianbg.com)

## Tools

| Tool | Route | What it does |
| --- | --- | --- |
| IEP Timeline Calculator | `/tools/iep-timeline` | Pins the 7-month Initial Enrollment Period to a birthday |
| Late Enrollment Penalty Estimator | `/tools/penalty-estimator` | Estimates one year of Part B and Part D late penalties at 2027 rates |
| Enrollment Window Today | `/tools/period-finder` | Names which of IEP, AEP, OEP, GEP, or SEP can apply |
| Coverage Path Quiz | `/tools/path-quiz` | Directional lean: Advantage, or Original Medicare plus Medigap |
| Medigap Plan Letter Guide | `/tools/med-supp-compare` | Compares standardized Medigap letters |
| Consult Worksheet | `/tools/client-worksheet` | Doctors, drugs, and contact details for a consult; print, or email the worksheet and PDF to the agent |
| IRMAA Bracket Checker | `/tools/irmaa-checker` | Estimates 2027 Part B and Part D income-related amounts from 2025 income |
| Still Working Past 65? | `/tools/working-past-65` | Checks whether delaying Part B may be OK, so confirm with your HR or benefits office |
| AEP Annual Review Checklist | `/tools/aep-checklist` | October 15–December 7 review list |

Also: `/glossary`, `/resources`, `/research`, `/privacy`, `/terms`.

## How data is kept

Tool answers stay in the browser tab (`sessionStorage`) until the tab closes. The site has no database and no accounts. On the consult worksheet, Send to agent sends that worksheet and a PDF by regular email after the visitor clicks Send to agent. The website does not keep a copy. Copies in the agent@freemedicaretools.com mailbox (Inbox, Sent, and Trash) are deleted within 14 days after they arrive. Other consult buttons are a `mailto` to `hello@freemedicaretools.com`. Dollar figures are educational estimates, not an official Medicare determination.

`WORKSHEET_EMAIL_TO` must be unset in production. It must never point at a personal inbox, including a personal Gmail address, when the message could contain real worksheet information. The production recipient is the agent mailbox (`WORKSHEET_AGENT_EMAIL`, default `agent@freemedicaretools.com`). The server refuses to send if `WORKSHEET_EMAIL_TO` is set while `NODE_ENV=production`, unless `WORKSHEET_EMAIL_PREVIEW=true` is also set on a preview host. `WORKSHEET_TRUST_PROXY=true` must be set on the Hostinger host. This repository cannot check that host. Set the flag only because Hostinger's proxy replaces `X-Forwarded-For`. Without it, the header is ignored and every visitor shares one limit of 60 send attempts per hour. Junk requests that fail the content-type, HTTPS, or Origin checks do not take a slot. Copies in the agent@freemedicaretools.com mailbox (Inbox, Sent, and Trash) are deleted within 14 days after they arrive. Before then, Leo may copy what he needs to compare plans for you into our client records. Client records are kept as long as the law and insurance-company contracts require. If someone does not become a client, those records are deleted within 1 year of last contact.

## Run locally

Requires Node.js 24 (see `.nvmrc`).

```bash
npm install
npm run dev
```

App runs at [http://127.0.0.1:43127](http://127.0.0.1:43127).

```bash
npm run build
npm start
```

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.

Brand constants: `src/lib/brand.ts`. Colors: `src/app/globals.css`.
