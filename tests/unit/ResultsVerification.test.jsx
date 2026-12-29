// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import Results from "../../src/components/Results.jsx";
import { ThemeProvider } from "../../src/lib/ThemeContext.jsx";

const FIRST = "R v Theroux, 1993 CanLII 134 (SCC)";
const SECOND = "R v Jordan, 2016 SCC 27";

const resultFor = (citation) => ({
  summary: "Summary.",
  criminal_code: [],
  case_law: [{ citation, title: citation, summary: "Case." }],
  civil_law: [],
  charter: [],
  analysis: "Analysis.",
  suggestions: [],
});

const verified = (citation) => ({
  [citation]: {
    status: "verified",
    url: "https://www.canlii.org/en/ca/scc/doc/2016/2016scc27/2016scc27.html",
  },
});

function view(data) {
  return (
    <ThemeProvider>
      <Results
        data={data}
        scenario="Scenario."
        scenarioSnippet="Scenario."
        filters={{}}
        addBookmark={vi.fn()}
        removeBookmark={vi.fn()}
        isBookmarked={() => false}
      />
    </ThemeProvider>
  );
}

// Each /api/verify call waits until the test answers it.
function mockVerify() {
  const pending = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((url, init) => {
      if (url !== "/api/verify") {
        return Promise.resolve({ ok: true, json: async () => ({}) });
      }
      return new Promise((resolve) => {
        pending.push({
          citations: JSON.parse(init.body).citations,
          answer: (body) =>
            act(async () => resolve({ ok: true, json: async () => body })),
        });
      });
    }),
  );
  return pending;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Results citation checks", () => {
  it("checks a low Criminal Code section apart from the Charter's", async () => {
    const calls = mockVerify();
    const code = "https://laws-lois.justice.gc.ca/eng/acts/C-46/section-8.html";
    const charter = "https://laws-lois.justice.gc.ca/eng/const/page-12.html";
    const { container } = render(
      view({
        ...resultFor(FIRST),
        case_law: [],
        criminal_code: [
          { citation: "s. 8", summary: "Code." },
          { citation: "s. 267(b)", summary: "Assault." },
        ],
        charter: [{ citation: "s. 8", summary: "Search." }],
      }),
    );
    expect(calls[0].citations).toEqual([
      "Criminal Code s. 8",
      "s. 267(b)",
      "Charter s. 8",
    ]);

    await calls[0].answer({
      "Criminal Code s. 8": { status: "verified", url: code },
      "Charter s. 8": { status: "verified", url: charter },
    });
    const links = [...container.querySelectorAll("a")].map((a) => a.href);
    expect(links.filter((href) => href === code)).toHaveLength(1);
    expect(links.filter((href) => href === charter)).toHaveLength(1);
  });

  it("checks new results even while an older check is still running", async () => {
    const calls = mockVerify();
    const { rerender } = render(view(resultFor(FIRST)));
    rerender(view(resultFor(SECOND)));

    expect(calls.map((c) => c.citations)).toEqual([[FIRST], [SECOND]]);

    await calls[1].answer(verified(SECOND));
    expect(screen.getByText("Case exists — read it on CanLII")).toBeTruthy();
  });

  it("ignores a late answer for results that were replaced", async () => {
    const calls = mockVerify();
    const { rerender } = render(view(resultFor(FIRST)));
    rerender(view(resultFor(SECOND)));

    await calls[1].answer(verified(SECOND));
    // The first check answers last. Applying it would drop SECOND's badge.
    await calls[0].answer(verified(FIRST));

    expect(screen.getByText("Case exists — read it on CanLII")).toBeTruthy();
  });
});

describe("Results cases CanLII has no record of", () => {
  const MISSING = "R v Example, 2015 SCC 9999";

  it("leaves a hidden case out of the PDF too", async () => {
    const calls = mockVerify();
    const data = resultFor(SECOND);
    data.case_law.push(resultFor(MISSING).case_law[0]);
    render(view(data));
    await calls[0].answer({
      ...verified(SECOND),
      [MISSING]: { status: "not_found" },
    });

    expect(screen.queryAllByText(MISSING)).toHaveLength(0);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /export pdf/i }));
    });
    const [, init] = globalThis.fetch.mock.calls.find(
      ([url]) => url === "/api/export-pdf",
    );
    expect(JSON.parse(init.body).case_law.map((c) => c.citation)).toEqual([
      SECOND,
    ]);
  });

  it("keeps a case a court source returned, even if CanLII has no record", async () => {
    const calls = mockVerify();
    const data = resultFor(MISSING);
    data.case_law[0].verificationStatus = "unverified";
    render(view(data));
    await calls[0].answer({ [MISSING]: { status: "not_found" } });

    expect(screen.getAllByText(MISSING).length).toBeGreaterThan(0);
  });
});

// The green line counted every case on our own list as verified on CanLII.
describe("Results count of cases verified on CanLII", () => {
  // api/_caseFinder.js marks cases from our curated list this way.
  const curated = (citation) => ({
    ...resultFor(citation).case_law[0],
    verificationStatus: "verified",
  });

  it("doesn't count a listed case that CanLII didn't confirm", async () => {
    const calls = mockVerify();
    const data = resultFor(FIRST);
    data.case_law = [curated(FIRST), curated(SECOND)];
    render(view(data));
    await calls[0].answer({
      ...verified(SECOND),
      [FIRST]: { status: "unverified" },
    });

    expect(screen.getAllByText(FIRST).length).toBeGreaterThan(0);
    expect(
      screen.queryByText(/\d of \d citations? verified on CanLII/),
    ).toBeNull();
  });

  it("shows the count when CanLII confirmed every case", async () => {
    const calls = mockVerify();
    const data = resultFor(FIRST);
    data.case_law = [curated(FIRST), curated(SECOND)];
    render(view(data));
    await calls[0].answer({ ...verified(FIRST), ...verified(SECOND) });

    expect(
      screen.getByText("2 of 2 citations verified on CanLII"),
    ).toBeTruthy();
  });
});
