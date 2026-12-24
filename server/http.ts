import "server-only";
import { NextResponse } from "next/server";
import { tick, toPublic } from "./engine";
import { readProgress, signProgress, type Progress } from "./progress";
import type { GameResponse } from "@/lib/types";

export function gameResponse(
  req: Request,
  action: (progress: Progress, now: number) => Omit<GameResponse, "state" | "token">,
) {
  const progress = readProgress(req.headers.get("x-hunt-progress"));
  if (!progress) return json({ error: "invalid-progress" }, 400);
  const now = Date.now();
  tick(progress, now);
  const result = action(progress, now);
  return json({
    ...result,
    state: toPublic(progress),
    token: progress.started ? signProgress(progress) : null,
  });
}

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const data = await req.json();
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}
