import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
// Read the original file on each request so the slides iframe gets the PDF
// bytes unchanged.
export const dynamic = "force-dynamic";

const PDF_PATH = path.join(process.cwd(), "content", "classes", "medicare101-v6.pdf");

export async function GET() {
  try {
    const bytes = await readFile(PDF_PATH);
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="medicare101-v6.pdf"',
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("The class slides are not available.", { status: 404 });
  }
}
