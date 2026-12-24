import QRCode from "qrcode";
import { CARD_LINES, FINAL_NOTE, START_CARD } from "@/server/secrets";
import { PrintButton } from "./PrintButton";
import { ResetButton } from "./ResetButton";

function siteOrigin() {
  return (process.env.SITE_URL || "https://secretsanta.smartquest2027.workers.dev").replace(/\/$/, "");
}

async function qr(payload: string) {
  return QRCode.toDataURL(payload, {
    width: 320,
    margin: 4,
    errorCorrectionLevel: "M",
  });
}

export async function AuthedKit({ easy }: { easy: boolean }) {
  const site = siteOrigin();
  const startUrl = `${site}/`;
  const startQr = await qr(startUrl);
  const cards = await Promise.all(
    CARD_LINES.map(async (card, index) => ({
      hy: card.hy,
      en: card.en,
      letter: card.letter,
      code: easy ? card.code : null,
      n: index + 1,
      qr: await qr(card.code),
    })),
  );

  return (
    <main className="kit-page">
      <div className="no-print kit-tools">
        <p>Organizer only. This page is not linked from the hunt.</p>
        {new URL(site).hostname === "localhost" && (
          <p>Set SITE_URL to the public address before printing the starting card.</p>
        )}
        <PrintButton />
        <ResetButton />
        <a href={easy ? "/print-kit" : "/print-kit-easy"}>
          {easy ? "QR only" : "Show printable codes"}
        </a>
        {" · "}
        <a href="/">Hunt page</a>
      </div>

      <article className="sheet">
        <p className="stop-no">Start · Սկիզբ</p>
        <p lang="hy">{START_CARD.hy}</p>
        <p lang="en">{START_CARD.en}</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="qr" src={startQr} alt="" />
        <p className="start-instructions">
          <span lang="hy">Սկանավորիր QR կոդը կամ մուտքագրիր այս հասցեն դիտարկիչում։</span>
          <span lang="en">Scan the QR code or type this address in your browser.</span>
        </p>
        <a className="start-url" href={startUrl}>{startUrl}</a>
      </article>

      {cards.map((card) => (
        <article className="sheet" key={card.n}>
          <p className="stop-no">
            Stop {card.n} · Կանգառ {card.n}
          </p>
          <p lang="hy">{card.hy}</p>
          <p lang="en">{card.en}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="qr" src={card.qr} alt="" />
          {card.code && <p className="card-code">Code · Կոդ <strong>{card.code}</strong></p>}
          <p className="big-letter">{card.letter}</p>
        </article>
      ))}

      <article className="sheet final-note">
        <p className="stop-no">Under the monitor · Մոնիտորի տակ</p>
        <p lang="hy">{FINAL_NOTE.hy}</p>
        <p lang="en">{FINAL_NOTE.en}</p>
      </article>
    </main>
  );
}
