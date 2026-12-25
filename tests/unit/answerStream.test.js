import { afterEach, describe, expect, it, vi } from "vitest";
import { createSectionReader } from "../../api/_answerStream.js";
import { callAnthropic } from "../../api/_anthropic.js";
import { readAnalyzeResponse } from "../../src/lib/analyzeStream.js";
import { replyEvents, sseBody } from "./helpers/sse.js";

const ANSWER = {
  summary: 'He said "stop, {now}" \\ and left, [allegedly]',
  criminal_code: [{ citation: "s. 348(1)(b)", summary: "Break, and enter" }],
  case_law: [],
  charter: [{ citation: "s. 8", nested: { a: [1, 2, { b: "}" }] } }],
  analysis: "Déjà vu — 100%",
};

function read(text, size) {
  const seen = [];
  const push = createSectionReader((key, value) => seen.push([key, value]));
  for (let i = 0; i < text.length; i += size) push(text.slice(i, i + size));
  return seen;
}

describe("createSectionReader", () => {
  it("gives every section, however the text is cut up", () => {
    for (const text of [
      JSON.stringify(ANSWER),
      JSON.stringify(ANSWER, null, 2),
      "```json\n" + JSON.stringify(ANSWER, null, 2) + "\n```",
    ]) {
      for (const size of [1, 2, 3, 7, 50, text.length]) {
        expect(read(text, size)).toEqual(Object.entries(ANSWER));
      }
    }
  });

  it("gives a section before the next one is finished", () => {
    expect(
      read('{"summary":"Theft","criminal_code":[{"citation":"s. 3', 5),
    ).toEqual([["summary", "Theft"]]);
  });

  it("stops at the first thing it can't read", () => {
    expect(read('{"summary":"ok","charter":[oops],"analysis":"x"}', 4)).toEqual([
      ["summary", "ok"],
    ]);
    // The finished text won't parse either, so the server will retry it.
    expect(read('Here you go: {"summary":"ok","analysis":"x"}', 4)).toEqual([]);
  });
});

describe("callAnthropic with onText", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });
  const call = (events, options = {}) => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      body: sseBody(events),
    }));
    return callAnthropic({
      messages: [],
      system: "s",
      apiKey: "k",
      timeoutMs: 5000,
      onText: () => {},
      ...options,
    });
  };

  it("returns what a plain call returns, and passes the text on as it comes", async () => {
    const pieces = [];
    const text = "```json\n" + JSON.stringify(ANSWER) + "\n```";
    const reply = await call(replyEvents(text, "max_tokens"), {
      onText: (piece) => pieces.push(piece),
    });
    expect(reply).toEqual({
      text: JSON.stringify(ANSWER),
      stopReason: "max_tokens",
      outputTokens: 42,
    });
    expect(pieces.join("")).toBe(text);
    expect(pieces.length).toBeGreaterThan(5);
    expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body).stream).toBe(true);
  });

  it("never passes thinking on as answer text", async () => {
    const thinking = {
      type: "content_block_delta",
      index: 0,
      delta: { type: "thinking_delta", thinking: "hmm" },
    };
    expect((await call([thinking, ...replyEvents("{}")])).text).toBe("{}");
  });

  it("fails on an error event or a stream that is cut short", async () => {
    const start = replyEvents('{"summary":"x"}').slice(0, 5);
    await expect(
      call([
        ...start,
        { type: "error", error: { type: "overloaded_error", message: "Busy" } },
      ]),
    ).rejects.toMatchObject({ message: "Busy", status: 529 });
    await expect(call(start)).rejects.toMatchObject({ status: 502 });
  });
});

describe("readAnalyzeResponse", () => {
  const lines = (events) => events.map((e) => `${JSON.stringify(e)}\n`).join("");
  const section = (key, value) => ({
    type: "section",
    requestId: "r1",
    key,
    value,
  });
  const streamed = (text) =>
    new Response(text, { headers: { "content-type": "application/x-ndjson" } });

  it("reads a plain JSON reply without calling onPartial", async () => {
    const onPartial = vi.fn();
    const reply = Response.json({ summary: "cached" });
    expect(await readAnalyzeResponse(reply, onPartial)).toEqual({
      summary: "cached",
    });
    expect(onPartial).not.toHaveBeenCalled();
  });

  it("resolves with the finished result, not the pieces", async () => {
    const result = { summary: "final", case_law: [] };
    const reply = streamed(
      lines([section("summary", "early"), { type: "done", result }]),
    );
    expect(await readAnalyzeResponse(reply, () => {})).toEqual(result);
  });

  it("rejects with the server's message, or a readable one if cut off", async () => {
    await expect(
      readAnalyzeResponse(
        streamed(lines([{ type: "error", error: "Took too long." }])),
        () => {},
      ),
    ).rejects.toThrow("Took too long.");
    const onPartial = vi.fn();
    await expect(
      readAnalyzeResponse(streamed(lines([section("summary", "x")])), onPartial),
    ).rejects.toThrow(/connection dropped/);
  });
});
