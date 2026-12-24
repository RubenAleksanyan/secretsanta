import { NextResponse } from "next/server";
import { json } from "@/server/http";
import { passphraseOk, printCookieValue } from "@/server/print-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function withCookie(res: NextResponse, req: Request) {
  const url = new URL(req.url);
  res.cookies.set("print_kit", printCookieValue(), {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return res;
}

export async function POST(req: Request) {
  const contentType = req.headers.get("content-type") || "";
  let pass = "";
  let kitPath = "/print-kit";
  if (contentType.includes("application/json")) {
    try {
      const body = await req.json();
      pass = String(body?.passphrase ?? "");
    } catch {
      pass = "";
    }
  } else {
    const form = await req.formData();
    if (form.get("kit") === "easy") kitPath = "/print-kit-easy";
    pass = String(form.get("passphrase") ?? "");
  }

  const jsonMode = contentType.includes("application/json");
  if (!passphraseOk(pass)) {
    if (jsonMode) return json({ ok: false }, 401);
    const url = new URL(kitPath + "?e=1", req.url);
    return NextResponse.redirect(url, 303);
  }

  if (jsonMode) return withCookie(json({ ok: true }), req);
  const url = new URL(kitPath, req.url);
  return withCookie(NextResponse.redirect(url, 303), req);
}
