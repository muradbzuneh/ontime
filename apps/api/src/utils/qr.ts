import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

const PICKUP_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates an HMAC-SHA256 signed QR token (`ord_<id>.<signature>`).
 */
export function signQrToken(
  payloadId: string,
  secret: string = env.QR_SIGNING_SECRET,
): string {
  const sig = createHmac("sha256", secret)
    .update(payloadId)
    .digest("hex")
    .slice(0, 24);
  return `ord_${payloadId}.${sig}`;
}

/**
 * Validates a QR token's HMAC-SHA256 signature in constant time.
 */
export function verifyQrTokenSignature(
  qrToken: string,
  secret: string = env.QR_SIGNING_SECRET,
): boolean {
  if (!qrToken.startsWith("ord_")) {
    return false;
  }

  const dotIndex = qrToken.indexOf(".");
  if (dotIndex <= 4) {
    return false;
  }

  const payloadId = qrToken.slice(4, dotIndex);
  const providedSig = qrToken.slice(dotIndex + 1);
  if (payloadId.length === 0 || providedSig.length !== 24) {
    return false;
  }

  const expectedSig = createHmac("sha256", secret)
    .update(payloadId)
    .digest("hex")
    .slice(0, 24);

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

/**
 * Generates a 6-character unambiguous uppercase pickup code.
 */
export function generatePickupCode(): string {
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i += 1) {
    const byte = bytes[i] ?? 0;
    code += PICKUP_CODE_ALPHABET[byte % PICKUP_CODE_ALPHABET.length];
  }
  return code;
}
