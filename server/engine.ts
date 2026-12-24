import "server-only";
import type { Copy, GameResponse, PuzzleView, PublicState, StopStatus } from "@/lib/types";
import {
  CIPHER,
  CODES,
  CSHARP,
  ENDING,
  FEN,
  FINALE_PASSWORD,
  PLACES,
  PROMPTS,
  staticHint,
} from "@/server/secrets";
import type { Progress } from "@/server/progress";

const GAP_MS = 60_000;

type Outcome = { ok: boolean; event: GameResponse["event"]; error?: "empty" | "idle" };

function miss(): Outcome {
  return { ok: false, event: "wrong" };
}

function empty(): Outcome {
  return { ok: false, event: "none", error: "empty" };
}

function idle(): Outcome {
  return { ok: false, event: "none", error: "idle" };
}

export function tick(progress: Progress, now: number) {
  if (!progress.started || progress.completed) return;
  if (progress.lastSeenAt != null) {
    const gap = now - progress.lastSeenAt;
    if (gap > 0 && gap <= GAP_MS) progress.elapsedMs += gap;
  }
  progress.lastSeenAt = now;
}

function registerFail(progress: Progress, key: string) {
  progress.fails[key] = (progress.fails[key] || 0) + 1;
  const fails = progress.fails[key];
  const already = progress.hintsUnlocked[key] || 0;
  let tier = already;
  if (fails >= 6) tier = 2;
  else if (fails >= 3) tier = 1;
  if (tier > already) {
    progress.hintsUsed += tier - already;
    progress.hintsUnlocked[key] = tier;
  }
}

function toggleAt(grid: number[], index: number) {
  const next = grid.slice();
  const r = Math.floor(index / 3);
  const c = index % 3;
  const flip = (rr: number, cc: number) => {
    if (rr < 0 || cc < 0 || rr > 2 || cc > 2) return;
    const k = rr * 3 + cc;
    next[k] = next[k] ? 0 : 1;
  };
  flip(r, c);
  flip(r - 1, c);
  flip(r + 1, c);
  flip(r, c - 1);
  flip(r, c + 1);
  return next;
}

function firstUsefulPress(grid: number[]): number | null {
  if (grid.every((cell) => cell === 0)) return null;
  const key = (g: number[]) => g.join("");
  const queue: { g: number[]; first: number | null }[] = [{ g: grid.slice(), first: null }];
  const seen = new Set([key(grid)]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.g.every((cell) => cell === 0)) return cur.first;
    for (let i = 0; i < 9; i++) {
      const ng = toggleAt(cur.g, i);
      const k = key(ng);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ g: ng, first: cur.first === null ? i : cur.first });
    }
  }
  return null;
}

function lightHint(grid: number[]): Copy {
  const index = firstUsefulPress(grid);
  if (index === null) {
    return {
      en: "Keep chasing the lights from the top.",
      hy: "Շարունակիր լույսերը հետապնդել վերևից։",
    };
  }
  return {
    en: `A useful cell index is ${index} (0-based, left to right, top to bottom).`,
    hy: `Օգտակար վանդակի ինդեքսը ${index} է (0-ից, ձախից աջ, վերևից ներքև)։`,
  };
}

function hintsFor(progress: Progress): Copy[] {
  let key: string | null = null;
  if (progress.started && progress.stage >= 1 && progress.stage <= 5 && !progress.revealed) {
    key = String(progress.stage);
  } else if (progress.stage === 6 && !progress.completed) {
    key = "finale";
  }
  if (!key) return [];
  const tier = progress.hintsUnlocked[key] || 0;
  const out: Copy[] = [];
  for (let t = 1; t <= tier; t++) {
    if (key === "4" && t === 2) out.push(lightHint(progress.lights));
    else {
      const hint = staticHint(key, t);
      if (hint) out.push(hint);
    }
  }
  return out;
}

function puzzleFor(progress: Progress): PuzzleView | null {
  if (!progress.started || progress.revealed || progress.completed) return null;
  const stage = progress.stage;
  if (stage < 1 || stage > 5) return null;
  const prompt = PROMPTS[stage];
  if (stage === 1) return { kind: "chess", prompt, fen: FEN };
  if (stage === 2) return { kind: "math", prompt };
  if (stage === 3) return { kind: "csharp", prompt, code: CSHARP };
  if (stage === 4) return { kind: "lights", prompt, grid: progress.lights.slice() };
  return { kind: "decode", prompt, cipher: CIPHER };
}

export function toPublic(progress: Progress): PublicState {
  const phase: PublicState["phase"] = !progress.started || progress.stage === 0
    ? "intro"
    : progress.completed || progress.stage >= 7
      ? "ending"
      : progress.stage === 6
        ? "finale"
        : progress.revealed
          ? "code"
          : "puzzle";

  const stops = [1, 2, 3, 4, 5].map((n) => {
    let status: StopStatus = "locked";
    if (progress.started && (progress.stage > n || progress.stage >= 6)) status = "cleared";
    else if (progress.started && progress.stage === n) status = "available";
    const showPlace = status === "cleared" || (status === "available" && progress.revealed);
    return { n, status, place: showPlace ? PLACES[n] : null };
  });

  return {
    phase,
    started: progress.started,
    completed: progress.completed,
    stops,
    puzzle: phase === "puzzle" ? puzzleFor(progress) : null,
    place: phase === "code" ? PLACES[progress.stage] : null,
    hints: phase === "puzzle" || phase === "finale" ? hintsFor(progress) : [],
    ending: phase === "ending" ? ENDING : null,
    elapsedMs: progress.elapsedMs,
    hintsUsed: progress.hintsUsed,
  };
}

export function beginGame(progress: Progress, now: number): Outcome {
  if (progress.started) return { ok: true, event: "none" };
  progress.started = true;
  progress.stage = 1;
  progress.revealed = false;
  progress.completed = false;
  progress.elapsedMs = 0;
  progress.lastSeenAt = now;
  return { ok: true, event: "none" };
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function chessCorrect(body: Record<string, unknown>): boolean | null {
  const from = text(body.from).trim().toLowerCase();
  const to = text(body.to).trim().toLowerCase();
  if (from || to) {
    if (!from || !to || from === to) return null;
    return from === "e1" && to === "e8";
  }
  const move = text(body.move) || text(body.answer);
  const normalized = move
    .trim()
    .toLowerCase()
    .replace(/[#+\s]/g, "")
    .replace(/[–—−]/g, "-");
  if (!normalized) return null;
  return normalized === "re8" || normalized === "e1e8" || normalized === "e1-e8";
}

function mathCorrect(answer: string) {
  return answer.trim() === "31";
}

function csharpCorrect(answer: string) {
  return answer.trim().replace(/,/g, " ").replace(/\s+/g, " ") === "33 123";
}

function decodeCorrect(answer: string) {
  return answer.trim().toLowerCase() === "knight";
}

function reveal(progress: Progress): Outcome {
  progress.revealed = true;
  return { ok: true, event: "solved" };
}

export function attempt(progress: Progress, body: Record<string, unknown>): Outcome {
  if (!progress.started || progress.completed || progress.revealed) return idle();
  if (progress.stage === 1) {
    const correct = chessCorrect(body);
    if (correct === null) return empty();
    if (!correct) {
      registerFail(progress, "1");
      return miss();
    }
    return reveal(progress);
  }
  if (progress.stage === 2) {
    const answer = text(body.answer);
    if (!answer.trim()) return empty();
    if (!mathCorrect(answer)) {
      registerFail(progress, "2");
      return miss();
    }
    return reveal(progress);
  }
  if (progress.stage === 3) {
    const answer = text(body.answer);
    if (!answer.trim()) return empty();
    if (!csharpCorrect(answer)) {
      registerFail(progress, "3");
      return miss();
    }
    return reveal(progress);
  }
  if (progress.stage === 4) {
    if (!body.check) return idle();
    if (progress.lights.every((cell) => cell === 0)) return reveal(progress);
    registerFail(progress, "4");
    return miss();
  }
  if (progress.stage === 5) {
    const answer = text(body.answer);
    if (!answer.trim()) return empty();
    if (!decodeCorrect(answer)) {
      registerFail(progress, "5");
      return miss();
    }
    return reveal(progress);
  }
  return idle();
}

export function toggleLight(progress: Progress, index: unknown): Outcome {
  if (!progress.started || progress.completed || progress.revealed || progress.stage !== 4) {
    return idle();
  }
  const cell = typeof index === "number" ? index : Number(index);
  if (!Number.isInteger(cell) || cell < 0 || cell > 8) return idle();
  progress.lights = toggleAt(progress.lights, cell);
  if (progress.lights.every((value) => value === 0)) return reveal(progress);
  return { ok: true, event: "none" };
}

export function submitCode(progress: Progress, raw: unknown): Outcome {
  if (!progress.started || progress.completed) return idle();
  const code = text(raw).trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!code) return empty();
  if (
    progress.stage >= 1 &&
    progress.stage <= 5 &&
    progress.revealed &&
    code === CODES[progress.stage - 1]
  ) {
    progress.stage = progress.stage === 5 ? 6 : progress.stage + 1;
    progress.revealed = false;
    return { ok: true, event: "advanced" };
  }
  return miss();
}

export function submitFinale(progress: Progress, raw: unknown): Outcome {
  if (progress.stage !== 6 || progress.completed) return idle();
  const guess = text(raw).trim().replace(/\s+/g, "").toLowerCase();
  if (!guess) return empty();
  if (guess !== FINALE_PASSWORD.toLowerCase()) {
    registerFail(progress, "finale");
    return miss();
  }
  progress.stage = 7;
  progress.completed = true;
  return { ok: true, event: "ending" };
}
