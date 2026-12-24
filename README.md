# David's Winter Hunt

A bilingual Armenian/English Secret Santa office treasure hunt built with Next.js. The browser only receives the active puzzle and already-earned clues; answers, card codes, future hiding places, and the final printed note remain in server-only modules.

## Run locally

Requirements: Node.js 20.9 or newer.

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`. The organizer kit is at `http://localhost:3000/print-kit`.

## Configure and print

Copy `.env.example` to `.env.local`, then set:

- `SITE_URL` to the final public HTTPS origin for the starting QR code. Each stop QR contains only the four-character code David enters in the hunt.
- `CARDS_PASSPHRASE` to a new, private organizer passphrase.
- `PROGRESS_SECRET` to a private signing key. Generate one with `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Set it as a Worker secret when deploying.

Deploy first, set `SITE_URL`, open `/print-kit`, sign in, and print. Use `/print-kit-easy` to include the card codes.

Place the five numbered cards in this order:

1. On the fridge
2. Under a sheet of paper at the printer area
3. Under Arine's monitor
4. In the meeting room
5. Inside the fridge

Put the separate final note under David's monitor.

## Deployment requirement

The browser stores the signed save in localStorage under `hunt-progress`. David must use the same browser profile and site address to resume. Either print kit can clear the save in that browser. Changing the signing key invalidates existing saves. The server verifies every step without persistent disk or a database.

Run the release checks with:

```powershell
npm run build
npm run test:hunt
npm audit --omit=dev
```
