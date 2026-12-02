import { NextResponse } from "next/server";
import { searchDocs } from "@/db/queries";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim();

  if (query.length < 2) {
    return NextResponse.json(
      { query, results: [], message: "Provide at least two characters." },
      { status: 200 },
    );
  }

  const results = await searchDocs(query);

  return NextResponse.json(
    {
      query,
      count: results.length,
      results: results.map((doc) => ({
        slug: doc.slug,
        title: doc.title,
        section: doc.section,
        summary: doc.summary,
        url: `/docs/${doc.slug}`,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
