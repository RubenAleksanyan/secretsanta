"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatMs, type Lang, ui } from "@/lib/i18n";
import { loadMuted, playChime, playFanfare, playWrong, primeSound, setMuted as saveMuted } from "@/lib/sound";
import type { Copy, GameResponse, PublicState } from "@/lib/types";
import { progressKey, request } from "@/lib/browser-progress";

const snow = Array.from({ length: 34 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  delay: -((i * 0.71) % 9),
  duration: 6 + (i % 7),
  size: 2 + (i % 3),
}));

const pieces: Record<string, string> = {
  k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟",
};

function tr(copy: Copy | undefined | null, lang: Lang) {
  return copy?.[lang] ?? "";
}

function parseFen(fen: string) {
  const rows = fen.split(" ")[0].split("/");
  const board: Record<string, string> = {};
  rows.forEach((row, r) => {
    let file = 0;
    for (const token of row) {
      if (/\d/.test(token)) file += Number(token);
      else {
        board[`${"abcdefgh"[file]}${8 - r}`] = token;
        file += 1;
      }
    }
  });
  return board;
}

function ChessBoard({ fen, lang, busy, onMove }: {
  fen: string;
  lang: Lang;
  busy: boolean;
  onMove: (from: string, to: string) => void;
}) {
  const board = useMemo(() => parseFen(fen), [fen]);
  const [selected, setSelected] = useState<string | null>(null);
  const squares = Array.from({ length: 64 }, (_, i) => {
    const row = Math.floor(i / 8);
    const col = i % 8;
    return `${"abcdefgh"[col]}${8 - row}`;
  });

  function choose(square: string) {
    if (busy) return;
    const piece = board[square];
    if (!selected) {
      if (piece && piece === piece.toUpperCase()) setSelected(square);
      return;
    }
    if (square === selected) {
      setSelected(null);
      return;
    }
    if (piece && piece === piece.toUpperCase()) {
      setSelected(square);
      return;
    }
    onMove(selected, square);
    setSelected(null);
  }

  return (
    <div className="board" role="grid" aria-label={lang === "en" ? "Chess board" : "Շախմատի տախտակ"}>
      {squares.map((square, i) => (
        <button
          className={`square ${(Math.floor(i / 8) + i) % 2 ? "dark" : "light"}${selected === square ? " selected" : ""}`}
          type="button"
          role="gridcell"
          aria-label={`${square}${board[square] ? ` ${board[square]}` : ""}`}
          aria-pressed={selected === square}
          disabled={busy}
          onClick={() => choose(square)}
          key={square}
        >
          <span className={board[square] === board[square]?.toUpperCase() ? "white-piece" : "black-piece"} aria-hidden="true">
            {pieces[board[square]?.toLowerCase()]}
          </span>
          {i % 8 === 0 && <small className="rank">{square[1]}</small>}
          {i >= 56 && <small className="file">{square[0]}</small>}
        </button>
      ))}
    </div>
  );
}

function Snow() {
  return <div className="snow" aria-hidden="true">{snow.map((flake, i) => (
    <i key={i} style={{ left: `${flake.left}%`, animationDelay: `${flake.delay}s`, animationDuration: `${flake.duration}s`, width: flake.size, height: flake.size }} />
  ))}</div>;
}

export function HuntClient() {
  const [state, setState] = useState<PublicState | null>(null);
  const [lang, setLang] = useState<Lang>("en");
  const [muted, setMuted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const [move, setMove] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<"wrong" | "empty" | "idle" | "offline" | null>(null);
  const [clock, setClock] = useState(0);
  const receivedAt = useRef(Date.now());
  const deepLinkHandled = useRef(false);

  const apply = useCallback((result: GameResponse) => {
    setState(result.state);
    receivedAt.current = Date.now();
    setClock(result.state.elapsedMs);
    setMessage(result.ok ? null : (result.error || "wrong"));
    if (result.event === "wrong") playWrong();
    if (result.event === "solved" || result.event === "advanced") playChime();
    if (result.event === "ending") playFanfare();
    if (result.event !== "none") {
      setAnswer("");
      setMove("");
      setCode("");
    }
  }, []);

  const run = useCallback(async (url: string, body?: Record<string, unknown>) => {
    primeSound();
    setBusy(true);
    try {
      apply(await request(url, body));
    } catch {
      setMessage("offline");
    } finally {
      setBusy(false);
    }
  }, [apply]);

  useEffect(() => {
    const stored = localStorage.getItem("hunt-lang");
    const initial = stored === "hy" ? "hy" : "en";
    setLang(initial);
    setMuted(loadMuted());
    void request("/api/state").then(apply).catch(() => setMessage("offline"));
    function onStorage(event: StorageEvent) {
      if (event.key === progressKey && event.newValue === null) window.location.reload();
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [apply]);

  useEffect(() => {
    if (!state || deepLinkHandled.current) return;
    const url = new URL(window.location.href);
    const unlock = url.searchParams.get("u");
    deepLinkHandled.current = true;
    if (!unlock) return;
    url.searchParams.delete("u");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    void run("/api/code", { code: unlock });
  }, [run, state]);

  useEffect(() => {
    if (!state?.started || state.completed) return;
    const timer = window.setInterval(() => setClock(state.elapsedMs + Date.now() - receivedAt.current), 1000);
    const heartbeat = window.setInterval(() => {
      void request("/api/heartbeat", {}).then(apply).catch(() => undefined);
    }, 15000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(heartbeat);
    };
  }, [apply, state?.completed, state?.elapsedMs, state?.started]);

  function changeLang(next: Lang) {
    setLang(next);
    localStorage.setItem("hunt-lang", next);
    document.documentElement.lang = next;
    document.documentElement.dataset.lang = next;
  }

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    saveMuted(next);
  }

  function submit(e: FormEvent, url: string, body: Record<string, unknown>) {
    e.preventDefault();
    void run(url, body);
  }

  const stage = state?.stops.find((stop) => stop.status === "available")?.n;
  const T = <K extends keyof typeof ui>(key: K) => ui[key][lang];

  return (
    <main className="world">
      <Snow />
      <header className="topbar">
        <div className="brand"><span aria-hidden="true">❄</span> {T("title")}</div>
        <div className="controls">
          <div className="lang-switch" aria-label={lang === "en" ? "Language" : "Լեզու"}>
            <button type="button" className={lang === "en" ? "active" : ""} aria-pressed={lang === "en"} onClick={() => changeLang("en")}>EN</button>
            <button type="button" className={lang === "hy" ? "active" : ""} aria-pressed={lang === "hy"} onClick={() => changeLang("hy")}>ՀԱՅ</button>
          </div>
          <button className="icon-button" type="button" onClick={toggleMute} aria-label={muted ? T("unmute") : T("mute")}>
            <span aria-hidden="true">{muted ? "♩×" : "♫"}</span> {muted ? T("unmute") : T("mute")}
          </button>
        </div>
      </header>

      {!state ? (
        <section className="panel loading" aria-live="polite">
          {message ? T(message) : <><span className="spinner" />{T("loading")}</>}
        </section>
      ) : (
        <div className="game-shell">
          <section className="panel adventure" aria-live="polite">
            {state.phase === "intro" && (
              <div className="intro">
                <div className="pixel-scene" aria-hidden="true" />
                <p className="eyebrow">{T("introEyebrow")}</p>
                <h1>{T("title")}</h1>
                <p className="lead">{T("intro")}</p>
                <button className="tap primary" disabled={busy} type="button" onClick={() => void run("/api/start", {})}>{T("begin")} <span aria-hidden="true">→</span></button>
              </div>
            )}

            {state.phase === "puzzle" && state.puzzle && (
              <div className="puzzle">
                <p className="eyebrow">{T("stop")} {stage} {T("ofFive")}</p>
                <h1>{tr(state.puzzle.prompt, lang)}</h1>

                {state.puzzle.kind === "chess" && <>
                  <ChessBoard fen={state.puzzle.fen} lang={lang} busy={busy} onMove={(from, to) => void run("/api/attempt", { from, to })} />
                  <form className="answer-form" onSubmit={(e) => submit(e, "/api/attempt", { move })}>
                    <label htmlFor="move">{T("moveLabel")}</label>
                    <div className="input-row"><input id="move" value={move} onChange={(e) => setMove(e.target.value)} placeholder="e2–e4" autoComplete="off" /><button className="tap primary" disabled={busy}>{T("check")}</button></div>
                  </form>
                </>}

                {state.puzzle.kind === "csharp" && <>
                  <pre className="code-block"><code>{state.puzzle.code}</code></pre>
                  <form className="answer-form output-form" onSubmit={(event) => {
                    const lines = new FormData(event.currentTarget);
                    submit(event, "/api/attempt", { answer: [lines.get("first"), lines.get("second")].join("\n") });
                  }}>
                    <label>{T("firstLine")}<input name="first" required autoComplete="off" /></label>
                    <label>{T("secondLine")}<input name="second" required autoComplete="off" /></label>
                    <button className="tap primary" disabled={busy}>{T("check")}</button>
                  </form>
                </>}
                {state.puzzle.kind === "decode" && <>
                  <p className="lead">{T("decodeHelp")}</p>
                  <div className="alphabet" lang="en">ABCDEFGHIJKLM<span>NOPQRSTUVWXYZ</span></div>
                  <div className="cipher" aria-label={`${lang === "en" ? "Cipher" : "Գաղտնագիր"}: ${state.puzzle.cipher}`}>
                    {Array.from(state.puzzle.cipher, (letter, index) => (
                      <span key={index}>{letter}<small>−{index + 1}</small></span>
                    ))}
                  </div>
                </>}
                {(state.puzzle.kind === "math" || state.puzzle.kind === "decode") && (
                  <form className="answer-form" onSubmit={(e) => submit(e, "/api/attempt", { answer })}>
                    <label htmlFor="answer">{T("answerLabel")}</label>
                    <div className="input-row"><input id="answer" value={answer} onChange={(e) => setAnswer(e.target.value)} autoComplete="off" autoCapitalize="off" /><button className="tap primary" disabled={busy}>{T("check")}</button></div>
                  </form>
                )}

                {state.puzzle.kind === "lights" && <>
                  <div className="lights" role="grid" aria-label={lang === "en" ? "Lights board" : "Լույսերի տախտակ"}>
                    {state.puzzle.grid.map((on, index) => <button key={index} type="button" role="gridcell" className={on ? "on" : "off"} aria-label={`${lang === "en" ? "Light" : "Լույս"} ${index + 1}: ${lang === "en" ? (on ? "on" : "off") : (on ? "միացված" : "անջատված")}`} disabled={busy} onClick={() => void run("/api/lights", { index })}><span /></button>)}
                  </div>
                  <button className="tap primary center" type="button" disabled={busy} onClick={() => void run("/api/attempt", { check: true })}>{T("check")}</button>
                </>}

                {state.hints.map((hint, i) => <aside className="hint" key={`${i}-${hint.en}`}><strong>{T("hintTitle")} {i + 1}</strong><p>{tr(hint, lang)}</p></aside>)}
              </div>
            )}

            {state.phase === "code" && (
              <div className="reveal">
                <div className="map-pin" aria-hidden="true">⌖</div>
                <p className="eyebrow">{T("hiddenHere")}</p>
                <h1>{tr(state.place, lang)}</h1>
                <p className="lead">{T("codeHelp")}</p>
                <form className="answer-form" onSubmit={(e) => submit(e, "/api/code", { code })}>
                  <label htmlFor="code">{T("codeLabel")}</label>
                  <div className="input-row"><input id="code" className="short-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={8} autoComplete="off" autoCapitalize="characters" /><button className="tap primary" disabled={busy}>{T("unlock")}</button></div>
                </form>
              </div>
            )}

            {state.phase === "finale" && (
              <div className="finale">
                <div className="lock" aria-hidden="true">▣</div>
                <p className="eyebrow">{T("finalBoss")}</p>
                <h1>{T("finaleTitle")}</h1>
                <p className="lead">{T("finaleHelp")}</p>
                <form className="answer-form" onSubmit={(e) => submit(e, "/api/finale", { password: answer })}>
                  <label htmlFor="final-answer">{T("answerLabel")}</label>
                  <div className="input-row"><input id="final-answer" value={answer} onChange={(e) => setAnswer(e.target.value.toUpperCase())} maxLength={10} autoComplete="off" autoCapitalize="characters" /><button className="tap primary" disabled={busy}>{T("unlock")}</button></div>
                </form>
                {state.hints.map((hint, i) => <aside className="hint" key={`${i}-${hint.en}`}><strong>{T("hintTitle")} {i + 1}</strong><p>{tr(hint, lang)}</p></aside>)}
              </div>
            )}

            {state.phase === "ending" && (
              <div className="ending">
                <div className="trophy" aria-hidden="true">★</div>
                <p className="eyebrow">{T("questComplete")}</p>
                <h1>{T("endingTitle")}</h1>
                <p className="final-direction">{tr(state.ending, lang)}</p>
                <div className="score-card"><h2>{T("score")}</h2><dl><div><dt>{T("time")}</dt><dd>{formatMs(state.elapsedMs)}</dd></div><div><dt>{T("hintsUsed")}</dt><dd>{state.hintsUsed}</dd></div></dl></div>
              </div>
            )}

            {message && <p className={`nudge ${message === "offline" ? "offline" : ""}`} role="alert">{T(message)}</p>}
          </section>

          <aside className="panel quest-log">
            <div className="quest-head"><h2>{T("quest")}</h2><div className="timer"><span>{T("time")}</span><strong>{formatMs(state.completed ? state.elapsedMs : clock)}</strong></div></div>
            <ol>
              {state.stops.map((stop) => <li className={stop.status} key={stop.n}><span className="status-icon" aria-hidden="true">{stop.status === "cleared" ? "✓" : stop.status === "available" ? "◆" : "×"}</span><div><strong>{T("stop")} {stop.n}</strong><span>{T(stop.status)}</span>{stop.place && <p>{tr(stop.place, lang)}</p>}</div></li>)}
            </ol>
            <div className="hint-count"><span>{T("hints")}</span><strong>{state.hintsUsed}</strong></div>
          </aside>
        </div>
      )}
    </main>
  );
}
