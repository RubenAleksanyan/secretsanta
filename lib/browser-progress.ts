import type { GameResponse } from "./types";

export const progressKey = "hunt-progress";

// Serialize timer updates and moves so each request uses the latest signed save.
let pending: Promise<unknown> = Promise.resolve();

export function request(url: string, body?: Record<string, unknown>) {
  const operation = async (): Promise<GameResponse> => {
    const saved = localStorage.getItem(progressKey);
    const headers = new Headers();
    if (saved !== null) headers.set("x-hunt-progress", saved);
    if (body) headers.set("Content-Type", "application/json");
    const response = await fetch(url, {
      method: body ? "POST" : "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Request failed (${response.status})`);
    const result: GameResponse = await response.json();
    if (localStorage.getItem(progressKey) !== saved) {
      throw new Error("Progress changed in another tab");
    }
    if (result.token) localStorage.setItem(progressKey, result.token);
    return result;
  };
  const next = pending.then(async () => navigator.locks
    ? navigator.locks.request(progressKey, operation)
    : operation());
  pending = next.catch(() => undefined);
  return next;
}
