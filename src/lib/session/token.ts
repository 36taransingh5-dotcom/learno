import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * The pupil's signed session token: "<pupilId>.<issuedAtSeconds>.<signature>".
 * No personal data, just the random pupil id. Signed with PUPIL_SESSION_SECRET.
 */
export const PUPIL_SESSION_DAYS = 120;

export function signPupilToken(pupilId: string, secret: string, issuedAt = Math.floor(Date.now() / 1000)): string {
  const body = `${pupilId}.${issuedAt}`;
  return `${body}.${sign(body, secret)}`;
}

export function verifyPupilToken(
  token: string | undefined,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): string | null {
  if (!token || secret.length < 16) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [pupilId, issuedAtRaw, signature] = parts;
  const expected = sign(`${pupilId}.${issuedAtRaw}`, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const issuedAt = Number(issuedAtRaw);
  if (!Number.isInteger(issuedAt) || issuedAt > now + 60) return null;
  if (now - issuedAt > PUPIL_SESSION_DAYS * 86400) return null;
  if (!/^[0-9a-f-]{36}$/.test(pupilId)) return null;
  return pupilId;
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}
