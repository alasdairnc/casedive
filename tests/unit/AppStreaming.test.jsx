// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../../src/App.jsx";
import { installViewport } from "./helpers/viewport.js";

const RESULT = {
  summary: "A break-in at night.",
  criminal_code: [{ citation: "s. 348(1)(b)", summary: "Break and enter" }],
  case_law: [
    {
      citation: "R v Grant, 2009 SCC 32",
      title: "R v Grant",
      summary: "Exclusion of evidence.",
      verificationStatus: "verified",
    },
  ],
  civil_law: [],
  charter: [],
  analysis: "",
  suggestions: [],
  meta: { requestId: "r1", case_law: { source: "retrieval_ranked" } },
};

let viewport;
let streams;
let verifyCalls;

// Each search gets a stream the test writes to by hand.
beforeEach(() => {
  viewport = installViewport(1280);
  streams = [];
  verifyCalls = 0;
  window.scrollTo = () => {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url) => {
      if (!String(url).includes("/api/analyze")) {
        verifyCalls += String(url).includes("/api/verify") ? 1 : 0;
        return Response.json({});
      }
      const body = new ReadableStream({
        start: (controller) => streams.push(controller),
      });
      return new Response(body, {
        headers: { "content-type": "application/x-ndjson" },
      });
    }),
  );
});
afterEach(() => {
  viewport.restore();
  vi.unstubAllGlobals();
});

const send = (event, stream = streams.at(-1)) =>
  act(async () => {
    stream.enqueue(new TextEncoder().encode(`${JSON.stringify(event)}\n`));
    await new Promise((r) => setTimeout(r, 0));
  });
const section = (key, value = RESULT[key]) => ({
  type: "section",
  requestId: "r1",
  key,
  value,
});
async function search(text = "Someone broke in at night") {
  fireEvent.change(screen.getByTestId("scenario-input"), {
    target: { value: text },
  });
  await act(async () => fireEvent.click(screen.getByTestId("research-submit")));
}

describe("App while an answer is being written", () => {
  it("drops the scroll to the results if the app goes away first", async () => {
    render(<App />);
    await search();
    window.scrollTo = vi.fn();
    Object.defineProperty(window, "scrollY", { value: 500, configurable: true });
    await send(section("summary"));
    cleanup();
    await new Promise((r) => setTimeout(r, 150));
    delete window.scrollY;
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it("shows sections as they land, and case law only once checked", async () => {
    render(<App />);
    await search();
    expect(screen.queryByTestId("results-section")).toBeNull();

    await send(section("summary"));
    screen.getByText("A break-in at night.");
    expect(screen.queryByText(/Checking case law/)).toBeNull();

    await send(section("criminal_code"));
    screen.getByText("s. 348(1)(b)");
    screen.getByText(/Checking case law/);
    const exportButton = screen.getByTestId("export-pdf-btn");
    expect(exportButton.disabled).toBe(true);
    expect(exportButton.textContent).toBe("Still writing…");
    expect(verifyCalls).toBe(0);
    const card = screen.getByText("s. 348(1)(b)");
    screen.getByText("Not checked yet");
    expect(screen.getByLabelText("Bookmark this citation").disabled).toBe(true);
    const spoken = screen.getByText(/More sections are on the way/);
    expect(spoken.getAttribute("aria-live")).toBe("polite");

    await send({ type: "done", result: RESULT });
    screen.getByText("R v Grant");
    expect(screen.queryByText(/Checking case law/)).toBeNull();
    // The same element: a new one wouldn't be announced.
    expect(screen.getByText("The answer is finished.")).toBe(spoken);
    expect(screen.queryByText("Not checked yet")).toBeNull();
    expect(exportButton.disabled).toBe(false);
    expect(verifyCalls).toBe(1);
    // The same card, not a new copy that would lose what the reader had open.
    expect(screen.getByText("s. 348(1)(b)")).toBe(card);
  });

  it("says where the reader was waiting that no case law was found", async () => {
    render(<App />);
    await search();
    const charter = [{ citation: "s. 8", summary: "Search and seizure" }];
    await send(section("criminal_code"));
    await send(section("charter", charter));
    const slot = document.getElementById("cd-section-case_law");
    const result = {
      ...RESULT,
      charter,
      case_law: [],
      meta: { case_law: { source: "retrieval", reason: "no_match" } },
    };
    await send({ type: "done", result });
    expect(document.getElementById("cd-section-case_law")).toBe(slot);
    expect(slot.textContent).toMatch(/Search CanLII manually/);
  });

  it("doesn't promise case law when the filter leaves it out", async () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Case Law" }));
    await search();
    await send(section("criminal_code"));
    expect(screen.queryByText(/Checking case law/)).toBeNull();
  });

  it("swaps a half-written answer for the error when it fails", async () => {
    render(<App />);
    await search();
    await send(section("summary"));
    await send({ type: "error", error: "The analysis took too long." });
    screen.getByText("The analysis took too long.");
    expect(screen.queryByTestId("results-section")).toBeNull();
    expect(screen.getByTestId("research-submit").disabled).toBe(false);
  });

  it("ignores a search that a newer one has overtaken", async () => {
    render(<App />);
    await search("First scenario");
    await send({ type: "done", result: RESULT });
    // Re-run it from history while a second search is still going.
    fireEvent.click(screen.getByRole("button", { name: "Edit search" }));
    await search("Second scenario");
    const [, second] = streams;
    fireEvent.click(screen.getByRole("button", { name: /history/i }));
    const rerun = await screen.findAllByRole("button", { name: /re-run/i });
    await act(async () => fireEvent.click(rerun[0]));
    expect(streams).toHaveLength(3);

    await send(section("summary", "Newest answer."));
    await send(section("summary", "Overtaken answer."), second);
    await send({ type: "error", error: "Overtaken error." }, second);
    screen.getByText("Newest answer.");
    expect(screen.queryByText(/Overtaken/)).toBeNull();
    expect(screen.getByTestId("research-submit").disabled).toBe(true);
  });
});
