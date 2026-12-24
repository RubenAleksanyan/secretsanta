import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

export function expectedPassphrase() {
  return process.env.CARDS_PASSPHRASE || "snow-ledger-2026";
}

export function passphraseOk(input: string) {
  const expected = expectedPassphrase();
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function printCookieValue() {
  return createHmac("sha256", "winter-hunt-print-kit")
    .update(expectedPassphrase())
    .digest("hex");
}

export function printCookieOk(value: string | undefined) {
  if (!value) return false;
  const good = printCookieValue();
  const a = Buffer.from(value);
  const b = Buffer.from(good);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
