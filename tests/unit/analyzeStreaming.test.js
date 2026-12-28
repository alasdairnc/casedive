// /api/analyze over a real socket, with only the outside services faked: what
// goes out early, and that the finished answer is the one a JSON reply gives.
import { createServer } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { replyEvents, sseBody } from "./helpers/sse.js";

vi.mock("../../api/_rateLimit.js", async (importOriginal) => ({
  ...(await importOriginal()),
  redis: null,
}));
vi.mock("../../api/_subscription.js", () => ({
  checkRequestRateLimit: async () => ({
    result: { allowed: true, limit: 5, remaining: 4, reset: 1 },
    identity: "ip",
  }),
}));
const retrieve = vi.fn();
vi.mock("../../api/_retrievalOrchestrator.js", () => ({
  runCaseLawRetrieval: retrieve,
}));

const { default: handler } = await import("../../api/analyze.js");

const SCENARIO = "He punched a stranger outside a bar and broke his jaw.";
const ANSWER = {
  summary: "A bar fight.",
  criminal_code: [
    // Both get fixed on the server: (a) needs a weapon, and s. 266 is the
    // broader copy of s. 266(b).
    { citation: "s. 267(a)", summary: "Assault causing injury" },
    { citation: "s. 266", summary: "Assault" },
    {
      citation: "s. 266(b)",
      summary: "Assault, summary conviction",
      charge_status: "charged",
    },
  ],
  case_law: [{ citation: "R v Invented, 2019 SCC 999", summary: "Unchecked" }],
  civil_law: [],
  charter: [{ citation: "s. 24(2)", summary: "Allows a court to exclude." }],
  analysis: "Consent is the live issue.",
  suggestions: [],
};
const CHECKED = {
  citation: "R v Jobidon, 1991 CanLII 77 (SCC)",
  title: "R v Jobidon",
  summary: "Consent to a fist fight is vitiated where bodily harm is intended.",
  matched_content: "assault punched bar consent bodily harm",
  year: "1991",
};

const realFetch = globalThis.fetch;
let server;
let url;
let replies;

beforeAll(async () => {
  process.env.ANTHROPIC_API_KEY = "test";
  process.env.CANLII_API_KEY = "test";
  server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk;
    req.body = JSON.parse(body);
    // The two helpers Vercel's Node runtime adds.
    res.status = (code) => ((res.statusCode = code), res);
    res.json = (data) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
      return res;
    };
    await handler(req, res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${server.address().port}`;
  globalThis.fetch = vi.fn(async (target, init) => {
    if (String(target).startsWith(url)) return realFetch(target, init);
    if (!String(target).startsWith("https://api.anthropic.com/")) {
      throw new Error(`unexpected call to ${target}`);
    }
    const reply = replies.shift();
    if (reply.status) {
      return Response.json({ error: { message: "x" } }, { status: reply.status });
    }
    const events = reply.events || replyEvents(reply.text);
    if (JSON.parse(init.body).stream) return new Response(sseBody(events));
    return Response.json({
      content: [{ type: "text", text: reply.text }],
      stop_reason: "end_turn",
      usage: { output_tokens: 42 },
    });
  });
});
afterAll(() => {
  globalThis.fetch = realFetch;
  server.close();
});
beforeEach(() => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  retrieve.mockReset().mockResolvedValue({ cases: [CHECKED], meta: {} });
  replies = [{ text: JSON.stringify(ANSWER) }];
});

const post = (accept) =>
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(accept && { accept }) },
    body: JSON.stringify({ scenario: SCENARIO }),
  });
const events = async (response) =>
  (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
const STREAM = "application/x-ndjson, application/json";

describe("/api/analyze streaming", () => {
  it("sends each section early and finishes with the same result as JSON", async () => {
    const response = await post(STREAM);
    expect(response.headers.get("content-type")).toContain("application/x-ndjson");
    expect(response.headers.get("cache-control")).toContain("no-transform");
    const sent = await events(response);

    replies = [{ text: JSON.stringify(ANSWER) }];
    const plain = await post();
    expect(plain.headers.get("content-type")).toContain("application/json");
    const expected = await plain.json();

    const done = sent.pop();
    expect(done.type).toBe("done");
    const { requestId, ...meta } = done.result.meta;
    expect({ ...done.result, meta: { ...meta, requestId: expected.meta.requestId } })
      .toEqual(expected);

    // What was shown early is what the finished answer says, fixes included.
    expect(sent.map((e) => e.key)).toEqual([
      "summary",
      "criminal_code",
      "civil_law",
      "charter",
      "analysis",
      "suggestions",
    ]);
    for (const event of sent) {
      expect(event.requestId).toBe(requestId);
      expect(event.value).toEqual(done.result[event.key]);
    }
    // The charge already laid leads, though the model listed it last.
    expect(done.result.criminal_code.map((c) => c.citation)).toEqual([
      "s. 266(b)",
      "s. 267(b)",
    ]);
    expect(done.result.charter[0].summary).toContain("must exclude it");
  });

  it("never sends the model's own case citations", async () => {
    const body = await (await post(STREAM)).text();
    expect(body).toContain("Jobidon");
    expect(body).not.toContain("Invented");
  });

  it("sends the sections before case law has been checked", async () => {
    let release;
    retrieve.mockImplementation(async ({ aiCaseLaw }) => {
      // The pass before the model call has no citations to look up.
      if (aiCaseLaw.length > 0) await new Promise((r) => (release = r));
      return { cases: [CHECKED], meta: {} };
    });
    const reader = (await post(STREAM)).body.getReader();
    const decoder = new TextDecoder();
    let text = "";
    while (!text.includes('"key":"suggestions"')) {
      text += decoder.decode((await reader.read()).value, { stream: true });
    }
    expect(text).not.toContain('"type":"done"');
    release();
    while (!text.includes('"type":"done"')) {
      text += decoder.decode((await reader.read()).value, { stream: true });
    }
  });

  it("makes one call when the model adds a note after the JSON", async () => {
    const noted = `\`\`\`json\n${JSON.stringify(ANSWER)}\n\`\`\`\n\n**Note:** that {case} does not exist.`;
    const calls = () =>
      globalThis.fetch.mock.calls.filter(([to]) => String(to).includes("anthropic"))
        .length;
    for (const accept of [STREAM, undefined]) {
      const before = calls();
      replies = [{ text: noted }];
      const response = await post(accept);
      expect(response.status).toBe(200);
      const result = accept
        ? (await events(response)).pop().result
        : await response.json();
      expect(result.analysis).toBe(ANSWER.analysis);
      expect(calls() - before).toBe(1);
    }
  });

  it("still retries a reply that was cut off", async () => {
    replies = [
      { text: JSON.stringify(ANSWER).slice(0, -20) },
      { text: JSON.stringify(ANSWER) },
    ];
    const response = await post();
    expect((await response.json()).analysis).toBe(ANSWER.analysis);
    expect(replies).toHaveLength(0);
  });

  it("keeps a retry off the page until it is finished", async () => {
    const cut = JSON.stringify({ ...ANSWER, summary: "First try." });
    replies = [
      { text: cut.slice(0, cut.indexOf('"charter"')) },
      { text: JSON.stringify(ANSWER) },
    ];
    const sent = await events(await post(STREAM));
    // Only the first try's sections: two answers must not mix on the page.
    expect(sent.slice(0, -1).map((e) => e.key)).toEqual([
      "summary",
      "criminal_code",
      "civil_law",
    ]);
    expect(sent[0].value).toBe("First try.");
    expect(sent.at(-1).result.summary).toBe("A bar fight.");
  });

  it("keeps the status code when it fails before anything was sent", async () => {
    replies = [{ status: 529 }];
    const response = await post(STREAM);
    expect(response.status).toBe(502);
    expect((await response.json()).error).toMatch(/unavailable/);
  });

  it("ends with an error line when it fails partway", async () => {
    replies = [
      {
        events: [
          ...replyEvents(JSON.stringify(ANSWER)).slice(0, 12),
          { type: "error", error: { type: "overloaded_error", message: "Busy" } },
        ],
      },
    ];
    const sent = await events(await post(STREAM));
    expect(sent[0].key).toBe("summary");
    expect(sent.at(-1)).toEqual({
      type: "error",
      error: "Analysis service temporarily unavailable.",
    });
  });

  it("finishes quietly when the reader leaves", async () => {
    let finished;
    const settled = new Promise((resolve) => (finished = resolve));
    retrieve.mockImplementation(async ({ aiCaseLaw }) => {
      if (aiCaseLaw.length > 0) {
        await new Promise((r) => setTimeout(r, 50));
        setTimeout(finished, 50);
      }
      return { cases: [CHECKED], meta: {} };
    });
    const reader = (await post(STREAM)).body.getReader();
    await reader.read();
    await reader.cancel();
    await settled;
    // The next search still works, so the closed socket broke nothing.
    replies = [{ text: JSON.stringify(ANSWER) }];
    expect((await events(await post(STREAM))).at(-1).type).toBe("done");
  });
});
