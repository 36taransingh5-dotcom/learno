import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { askOpenAI } = await import("./openai");

function reply(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function choice(content: string | null, extra: Record<string, unknown> = {}) {
  return { choices: [{ finish_reason: "stop", message: { content, refusal: null, ...extra } }] };
}

describe("askOpenAI", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubEnv("OPENAI_MODEL", "");
  });
  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("returns no-api-key without calling the network", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "no-api-key" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("parses a structured reply and sends a strict schema with the default model", async () => {
    fetchMock.mockResolvedValueOnce(reply(choice(JSON.stringify({ text: "Line up the decimal points.", steps: [] }))));
    expect(await askOpenAI("q")).toEqual({ ok: true, reply: { text: "Line up the decimal points.", steps: [] } });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.model).toBe("gpt-6-luna");
    expect(body.reasoning_effort).toBe("none");
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.messages[0].role).toBe("system");
  });

  it("does not send reasoning_effort to a non-reasoning model", async () => {
    vi.stubEnv("OPENAI_MODEL", "gpt-4.1-mini");
    fetchMock.mockResolvedValueOnce(reply(choice(JSON.stringify({ text: "ok", steps: [] }))));
    await askOpenAI("q");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).reasoning_effort).toBeUndefined();
  });

  it("treats refusals, truncation and bad JSON as failures", async () => {
    fetchMock.mockResolvedValueOnce(reply(choice(null, { refusal: "no" })));
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "refusal" });
    fetchMock.mockResolvedValueOnce(reply({ choices: [{ finish_reason: "length", message: { content: "{" } }] }));
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "max-tokens" });
    fetchMock.mockResolvedValueOnce(reply(choice(JSON.stringify({ text: 3 }))));
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "unparsed" });
  });

  it("retries once on 429/5xx, not on 4xx", async () => {
    fetchMock
      .mockResolvedValueOnce(reply({}, 503))
      .mockResolvedValueOnce(reply(choice(JSON.stringify({ text: "ok", steps: ["a"] }))));
    expect(await askOpenAI("q")).toEqual({ ok: true, reply: { text: "ok", steps: ["a"] } });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(reply({}, 401));
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "api-401" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never throws on network errors", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    expect(await askOpenAI("q")).toEqual({ ok: false, reason: "error" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
