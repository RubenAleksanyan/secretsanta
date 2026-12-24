import { toggleLight } from "@/server/engine";
import { gameResponse, readJson } from "@/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await readJson(req);
  return gameResponse(req, (progress) => toggleLight(progress, body.index));
}
