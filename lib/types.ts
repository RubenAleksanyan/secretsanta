export type Copy = { hy: string; en: string };

export type StopStatus = "locked" | "available" | "cleared";

export type StopView = {
  n: number;
  status: StopStatus;
  place: Copy | null;
};

export type PuzzleView =
  | { kind: "chess"; prompt: Copy; fen: string }
  | { kind: "math"; prompt: Copy }
  | { kind: "csharp"; prompt: Copy; code: string }
  | { kind: "lights"; prompt: Copy; grid: number[] }
  | { kind: "decode"; prompt: Copy; cipher: string };

export type Phase = "intro" | "puzzle" | "code" | "finale" | "ending";

export type PublicState = {
  phase: Phase;
  started: boolean;
  completed: boolean;
  stops: StopView[];
  puzzle: PuzzleView | null;
  place: Copy | null;
  hints: Copy[];
  ending: Copy | null;
  elapsedMs: number;
  hintsUsed: number;
};

export type GameEvent = "none" | "wrong" | "solved" | "advanced" | "ending";

export type GameResponse = {
  token: string | null;
  ok: boolean;
  event: GameEvent;
  error?: "empty" | "idle";
  state: PublicState;
};
