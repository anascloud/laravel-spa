import { NextResponse } from "next/server";
import { subscribe } from "@/db/queries";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  const wantsJson = contentType.includes("application/json");

  let email = "";
  let source = "landing";

  if (wantsJson) {
    const body = (await request.json().catch(() => ({}))) as {
      email?: unknown;
      source?: unknown;
    };
    email = typeof body.email === "string" ? body.email : "";
    source = typeof body.source === "string" ? body.source : "landing";
  } else {
    const form = await request.formData().catch(() => null);
    email = form ? String(form.get("email") ?? "") : "";
    source = form ? String(form.get("source") ?? "landing") : "landing";
  }

  const result = await subscribe(email, source);

  if (wantsJson) {
    const status = result === "invalid" ? 422 : result === "duplicate" ? 409 : 201;

    return NextResponse.json({ ok: result === "created", result }, { status });
  }

  const status =
    result === "created" ? "ok" : result === "duplicate" ? "duplicate" : "invalid";

  // Relative redirect keeps the browser on the public origin, even behind the
  // preview proxy (where request.url may report an internal bind address).
  return new Response(null, {
    status: 303,
    headers: {
      Location: `/?subscribed=${status}#newsletter`,
      "Cache-Control": "no-store",
    },
  });
}
