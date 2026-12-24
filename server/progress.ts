import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { LIGHTS_START } from "@/server/secrets";

export type Progress = {
  version: 1;
  started: boolean;
  completed: boolean;
  elapsedMs: number;
  lastSeenAt: number | null;
  stage: number;
  revealed: boolean;
  fails: Record<string, number>;
  hintsUnlocked: Record<string, number>;
  hintsUsed: number;
  lights: number[];
};

export function freshProgress(): Progress {
  return {
    version: 1,
    started: false,
    completed: false,
    elapsedMs: 0,
    lastSeenAt: null,
    stage: 0,
    revealed: false,
    fails: {},
    hintsUnlocked: {},
    hintsUsed: 0,
    lights: [...LIGHTS_START],
  };
}

function signature(payload: string) {
  const secret = process.env.PROGRESS_SECRET;
  if (!secret || secret.length < 32) throw new Error("Configure PROGRESS_SECRET");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function signProgress(progress: Progress) {
  const payload = Buffer.from(JSON.stringify(progress)).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export function readProgress(token: string | null): Progress | null {
  if (token === null) return freshProgress();
  if (token.length > 4096) return null;
  const [payload, mac, extra] = token.split(".");
  if (!payload || !mac || extra !== undefined) return null;
  const expected = Buffer.from(signature(payload));
  const actual = Buffer.from(mac);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  const progress: Progress = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  return progress.version === 1 ? progress : null;
}
