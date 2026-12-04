import type { Metadata } from "next";
import { ClientWorksheetPrintDocument } from "@/components/tools/client-worksheet-print";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Medicare client worksheet — printable PDF",
  description:
    "Printable Medicare worksheet: contact, benefits, prescriptions, and doctors for your own records. A consult is optional.",
  openGraph: {
    title: `Client worksheet · ${BRAND.name}`,
  },
  robots: { index: false, follow: false },
};

export default function ClientWorksheetPrintPage() {
  return (
    <div className="bg-white">
      <ClientWorksheetPrintDocument />
    </div>
  );
}
