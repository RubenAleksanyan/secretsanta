import { beginGame } from "@/server/engine";
import { gameResponse } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(req: Request) {
  return gameResponse(req, (progress, now) => beginGame(progress, now));
}
