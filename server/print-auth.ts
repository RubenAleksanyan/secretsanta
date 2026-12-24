import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

function expectedPassphrase() {
  return process.env.CARDS_PASSPHRASE;
}

export function passphraseOk(input: string) {
  const expected = expectedPassphrase();
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) {
    timingSafeEqual(b, b);
    return false;
  }
  return timingSafeEqual(a, b);
}

export function printCookieValue() {
  const expected = expectedPassphrase();
  if (!expected) throw new Error("Configure CARDS_PASSPHRASE");
  return createHmac("sha256", "winter-hunt-print-kit")
    .update(expected)
    .digest("hex");
}

export function printCookieOk(value: string | undefined) {
  if (!value || !expectedPassphrase()) return false;
  const good = printCookieValue();
  const a = Buffer.from(value);
  const b = Buffer.from(good);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
