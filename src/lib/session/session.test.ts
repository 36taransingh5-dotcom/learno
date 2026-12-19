import { describe, expect, it } from "vitest";
import { CODE_ALPHABET, formatCode, generateCode, normaliseCode } from "../codes";
import { signPupilToken, verifyPupilToken } from "./token";

const SECRET = "a-test-secret-that-is-long-enough";
const ID = "123e4567-e89b-12d3-a456-426614174000";

describe("pupil codes", () => {
  it("match the database constraint", () => {
    const pattern = /^[ACDEFGHJKMNPQRTWXY3479]{6}$/;
    for (let i = 0; i < 500; i++) expect(generateCode()).toMatch(pattern);
    expect(CODE_ALPHABET).toHaveLength(22);
  });

  it("normalise what pupils type", () => {
    expect(normaliseCode(" acd-347 ")).toBe("ACD347");
    expect(normaliseCode("ACD 347")).toBe("ACD347");
    expect(normaliseCode("ABC123")).toBeNull();
    expect(normaliseCode("ACD34")).toBeNull();
    expect(formatCode("ACD347")).toBe("ACD 347");
  });
});

describe("pupil session token", () => {
  const now = 1_800_000_000;
  it("round-trips", () => {
    expect(verifyPupilToken(signPupilToken(ID, SECRET, now), SECRET, now + 10)).toBe(ID);
  });
  it("rejects tampering, other secrets, expiry and short secrets", () => {
    const t = signPupilToken(ID, SECRET, now);
    const other = "223e4567-e89b-12d3-a456-426614174000";
    expect(verifyPupilToken(t.replace(ID, other), SECRET, now)).toBeNull();
    expect(verifyPupilToken(t, SECRET + "x", now)).toBeNull();
    expect(verifyPupilToken(t, SECRET, now + 121 * 86400)).toBeNull();
    expect(verifyPupilToken(signPupilToken(ID, "short", now), "short", now)).toBeNull();
    expect(verifyPupilToken(undefined, SECRET, now)).toBeNull();
    expect(verifyPupilToken("garbage", SECRET, now)).toBeNull();
  });
});
