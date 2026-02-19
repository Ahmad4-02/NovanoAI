import crypto from "crypto";
import { env } from "../env.js";

export function verifyMetaSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined
): boolean {
  try {
    if (!signatureHeader) return false;

    const expectedPrefix = "sha256=";
    if (!signatureHeader.startsWith(expectedPrefix)) return false;

    const receivedSignature = signatureHeader.slice(expectedPrefix.length);

    // تأكد إنها hex string صحيحة
    if (!/^[a-f0-9]+$/i.test(receivedSignature)) return false;

    const computedSignature = crypto
      .createHmac("sha256", env.META_APP_SECRET)
      .update(rawBody)
      .digest("hex");

    const receivedBuffer = Buffer.from(receivedSignature, "hex");
    const computedBuffer = Buffer.from(computedSignature, "hex");

    // مهم جداً: لازم يكونوا نفس الطول
    if (receivedBuffer.length !== computedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(receivedBuffer, computedBuffer);
  } catch {
    return false;
  }
}
