import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import path from "node:path";
import process from "node:process";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const port = 3217;
const origin = `http://127.0.0.1:${port}`;
let token = null;
const testPassphrase = randomBytes(32).toString("hex");
const nextBin = path.join("node_modules", "next", "dist", "bin", "next");

const server = spawn(process.execPath, [nextBin, "start", "--hostname", "127.0.0.1", "--port", String(port)], {
  env: {
    ...process.env,
    PROGRESS_SECRET: randomBytes(32).toString("hex"),
    CARDS_PASSPHRASE: testPassphrase,
    SITE_URL: "https://secretsanta.smartquest2027.workers.dev/",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let logs = "";
server.stdout.on("data", (chunk) => { logs += chunk; });
server.stderr.on("data", (chunk) => { logs += chunk; });

async function call(url, body) {
  const response = await fetch(`${origin}${url}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(token ? { "x-hunt-progress": token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  assert.equal(response.status, 200, `${url} returned ${response.status}`);
  const result = await response.json();
  token = result.token;
  return result;
}

async function waitForServer() {
  for (let i = 0; i < 90; i += 1) {
    try {
      return await call("/api/state");
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw new Error(`Server did not start.\n${logs}`);
}

function toggle(grid, index) {
  const next = [...grid];
  const row = Math.floor(index / 3);
  const col = index % 3;
  for (const [r, c] of [[row, col], [row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]]) {
    if (r >= 0 && r < 3 && c >= 0 && c < 3) next[r * 3 + c] ^= 1;
  }
  return next;
}

function lightsSolution(start) {
  for (let mask = 0; mask < 512; mask += 1) {
    let grid = [...start];
    const presses = [];
    for (let i = 0; i < 9; i += 1) {
      if (mask & (1 << i)) {
        grid = toggle(grid, i);
        presses.push(i);
      }
    }
    if (grid.every((cell) => cell === 0)) return presses;
  }
  throw new Error("Lights puzzle has no solution");
}

try {
  let result = await waitForServer();
  assert.equal(result.state.phase, "intro");

  const lockedKit = await fetch(`${origin}/print-kit`);
  assert.match(await lockedKit.text(), /Organizer passphrase/);
  const lockedEasy = await fetch(`${origin}/print-kit-easy`);
  const lockedEasyHtml = await lockedEasy.text();
  assert.match(lockedEasyHtml, /Organizer passphrase/);
  assert.doesNotMatch(lockedEasyHtml, /K7NP|storage room/);
  const login = await fetch(`${origin}/api/print/login`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ passphrase: testPassphrase, kit: "easy" }),
  });
  assert.equal(login.status, 303);
  assert.equal(new URL(login.headers.get("location")).pathname, "/print-kit-easy");
  const cookie = login.headers.get("set-cookie")?.split(";", 1)[0];
  assert.ok(cookie, "Print login should set an organizer cookie");
  const printableKit = await fetch(`${origin}/print-kit`, { headers: { cookie } });
  const printableHtml = await printableKit.text();
  assert.equal(printableHtml.match(/<img\b[^>]*class="qr"/g)?.length, 6);
  const payloads = Array.from(printableHtml.matchAll(/<img\b[^>]*src="data:image\/png;base64,([^"]+)"/g), ([, encoded]) => {
    const { data, width, height } = PNG.sync.read(Buffer.from(encoded, "base64"));
    return jsQR(new Uint8ClampedArray(data), width, height)?.data;
  });
  assert.deepEqual(payloads, ["https://secretsanta.smartquest2027.workers.dev/", "K7NP", "Q2VX", "M4HT", "B9WL", "R3CD"]);
  assert.doesNotMatch(printableHtml, /localhost|Code · Կոդ|K7NP|Q2VX|M4HT|B9WL|R3CD/);
  assert.match(printableHtml, /storage room/);
  const easyKit = await fetch(`${origin}/print-kit-easy`, { headers: { cookie } });
  assert.match(easyKit.headers.get("cache-control"), /no-store/);
  const easyHtml = await easyKit.text();
  for (const html of [printableHtml, easyHtml]) {
    assert.match(html, /type this address in your browser/);
    const links = Array.from(html.matchAll(/<a class="start-url" href="([^"]+)">([^<]+)<\/a>/g));
    assert.deepEqual(links.map((link) => [link[1], link[2]]), [[payloads[0], payloads[0]]]);
  }
  const printedCodes = Array.from(easyHtml.matchAll(/class="card-code"[^>]*>[^<]*<strong>([^<]+)<\/strong>/g), match => match[1]);
  assert.deepEqual(printedCodes, payloads.slice(1));
  assert.equal(easyHtml.match(/<img\b[^>]*class="qr"/g)?.length, 6);

  result = await call("/api/start", {});
  assert.equal(result.state.puzzle.kind, "chess");
  assert.ok(token);
  const [payload, signature] = token.split(".");
  const edited = JSON.parse(Buffer.from(payload, "base64url").toString());
  edited.stage = 6;
  const changed = Buffer.from(JSON.stringify(edited)).toString("base64url");
  const tampered = await fetch(`${origin}/api/state`, {
    headers: { "x-hunt-progress": `${changed}.${signature}` },
  });
  assert.equal(tampered.status, 400);
  const separateBrowser = await fetch(`${origin}/api/state`);
  assert.equal((await separateBrowser.json()).state.phase, "intro");
  assert.equal((await call("/api/state")).state.puzzle.kind, "chess");
  result = await call("/api/code", { code: "K7NP" });
  assert.equal(result.ok, false, "A card must not skip its unsolved puzzle");
  assert.equal(result.state.puzzle.kind, "chess");
  result = await call("/api/attempt", { from: "e1", to: "e8" });
  assert.equal(result.state.phase, "code");
  result = await call("/api/code", { code: "K7NP" });
  assert.equal(result.state.puzzle.kind, "math");

  await call("/api/attempt", { answer: "31" });
  result = await call("/api/code", { code: "Q2VX" });
  assert.equal(result.state.puzzle.kind, "csharp");

  await call("/api/attempt", { answer: "33\n123" });
  result = await call("/api/code", { code: "M4HT" });
  assert.equal(result.state.puzzle.kind, "lights");

  for (const index of lightsSolution(result.state.puzzle.grid)) {
    result = await call("/api/lights", { index });
  }
  assert.equal(result.state.phase, "code");
  result = await call("/api/code", { code: "B9WL" });
  assert.equal(result.state.puzzle.kind, "decode");

  await call("/api/attempt", { answer: "knight" });
  result = await call("/api/code", { code: "R3CD" });
  assert.equal(result.state.phase, "finale");
  result = await call("/api/finale", { password: "GIFTS" });
  assert.equal(result.state.phase, "ending");
  assert.equal(result.state.completed, true);
  assert.equal(JSON.stringify(result.state).toLowerCase().includes("storage room"), false, "The web ending must not reveal the final room");

  console.log("Hunt smoke test passed: all five stops, card gates, and finale.");
} finally {
  server.kill();
}
