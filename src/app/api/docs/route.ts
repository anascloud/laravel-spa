import { NextResponse } from "next/server";
import { listDocs } from "@/db/queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const docs = await listDocs();

  return NextResponse.json(
    {
      count: docs.length,
      docs: docs.map((doc) => ({
        slug: doc.slug,
        title: doc.title,
        section: doc.section,
        summary: doc.summary,
        badge: doc.badge,
        position: doc.position,
        url: `/docs/${doc.slug}`,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
