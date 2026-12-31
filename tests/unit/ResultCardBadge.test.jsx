// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PropertySymbol } from "happy-dom";
import ResultCard from "../../src/components/ResultCard.jsx";
import { ThemeProvider } from "../../src/lib/ThemeContext.jsx";

const CANLII_URL =
  "https://www.canlii.org/en/ca/scc/doc/2024/2024scc1/2024scc1.html";

function renderCard() {
  const onCardClick = vi.fn();
  render(
    <ThemeProvider>
      <ResultCard
        item={{
          citation: "R v Example, 2024 SCC 1",
          title: "R v Example",
          summary: "Example summary.",
          court: "SCC",
          year: "2024",
        }}
        type="case_law"
        verification={{ status: "verified", url: CANLII_URL }}
        onCardClick={onCardClick}
      />
    </ThemeProvider>,
  );
  return { onCardClick };
}

let openSpy;

beforeEach(() => {
  // happy-dom's anchor click calls open() on its own window, not the global
  // copy vitest installs, so stub that one to keep the test off the network
  openSpy = vi
    .spyOn(document[PropertySymbol.window], "open")
    .mockReturnValue(null);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ResultCard verification badge", () => {
  it("opens CanLII without opening the case summary", () => {
    const { onCardClick } = renderCard();

    fireEvent.click(screen.getByRole("link", { name: /case exists/i }));

    expect(openSpy).toHaveBeenCalledWith(
      CANLII_URL,
      "_blank",
      expect.any(String),
    );
    expect(onCardClick).not.toHaveBeenCalled();
  });

  it("Enter on the badge does not open the case summary", () => {
    const { onCardClick } = renderCard();

    fireEvent.keyDown(
      screen.getByRole("link", { name: /case exists/i }),
      { key: "Enter" },
    );

    expect(onCardClick).not.toHaveBeenCalled();
  });

  it("clicking the card body still opens the case summary", () => {
    const { onCardClick } = renderCard();

    fireEvent.click(screen.getByText("Example summary."));

    expect(onCardClick).toHaveBeenCalledTimes(1);
  });
});

describe("ResultCard badge for a citation that could not be confirmed", () => {
  const SEARCH_URL = "https://www.canlii.org/en/#search/text=example";

  function renderUnverified({ type = "case_law", verification, ...item }) {
    render(
      <ThemeProvider>
        <ResultCard
          item={{ summary: "Example summary.", ...item }}
          type={type}
          verification={{
            status: "unverified",
            searchUrl: SEARCH_URL,
            ...verification,
          }}
        />
      </ThemeProvider>,
    );
    return screen.getByRole("link");
  }

  it.each([
    ["a neutral citation", "R v Example, 2010 SCC 9999", "2010"],
    ["the first year after the cut-off", "R v Example, 2000 SCC 9999", "2000"],
    ["an SCR citation", "R v Example, [2001] 1 SCR 9999", "2001"],
    ["a citation that disagrees with the year field", "R v Example, 2010 SCC 9999", "1995"],
    ["a case with no readable year", "R v Example", undefined],
  ])("does not call %s pre-2000", (_label, citation, year) => {
    const link = renderUnverified({ citation, year });

    expect(link.textContent).toContain("Not confirmed — check CanLII");
    expect(link.textContent).not.toMatch(/before 2000/i);
    expect(screen.queryByText(/before the citations it reads/)).toBeNull();
    expect(link.getAttribute("href")).toBe(SEARCH_URL);
  });

  it.each([
    ["an SCR citation", "R v Example, [1990] 2 SCR 9999", undefined],
    ["a CanLII citation", "R v Example, 1999 CanLII 9999 (SCC)", undefined],
    ["the year field when the citation can't be read", "R v Example", "1988"],
  ])("keeps the pre-2000 label for %s", (_label, citation, year) => {
    const link = renderUnverified({ citation, year });

    expect(link.textContent).toContain("Decided before 2000 — check CanLII");
    // The label alone left people guessing why an old case wasn't confirmed.
    expect(screen.getByText(/before the citations it reads/)).toBeTruthy();
  });

  it("sends an unconfirmed Criminal Code section to Justice Laws", () => {
    const url = "https://laws-lois.justice.gc.ca/eng/acts/c-46/section-9999.html";
    const link = renderUnverified({
      type: "criminal_code",
      citation: "s. 9999",
      verification: { url },
    });

    expect(link.textContent).toContain(
      "Section not confirmed — check Justice Laws",
    );
    expect(link.getAttribute("href")).toBe(url);
  });
});

describe("ResultCard badge for a section whose paragraph wasn't checked", () => {
  const URL = "https://laws-lois.justice.gc.ca/eng/acts/c-46/section-267.html";
  const NOTE = /we only check section numbers here/i;

  function renderSection(verification, item = { citation: "s. 267(b)" }) {
    render(
      <ThemeProvider>
        <ResultCard
          item={{ summary: "Example summary.", ...item }}
          type="criminal_code"
          verification={{ status: "verified", url: URL, ...verification }}
        />
      </ThemeProvider>,
    );
    return screen.getByRole("link");
  }

  it("names the section it confirmed and says what the check leaves out", () => {
    const link = renderSection({ paragraphChecked: false });

    expect(link.textContent).toContain("Section 267 exists — read it on Justice Laws");
    expect(link.getAttribute("href")).toBe(URL);
    expect(screen.getByText(NOTE).textContent).toBe(
      "We only check section numbers here, not the (b) in s. 267(b).",
    );
  });

  it("names the paragraph too when that was checked", () => {
    const link = renderSection(
      { paragraphChecked: true },
      { citation: "s. 24(2)" },
    );

    expect(link.textContent).toContain("Section 24(2) exists — read it on Justice Laws");
    expect(screen.queryByText(NOTE)).toBeNull();
  });

  it("keeps the plain label for a bookmark saved without paragraphChecked", () => {
    const link = renderSection({});

    expect(link.textContent).toContain("Section exists — read it on Justice Laws");
    expect(screen.queryByText(NOTE)).toBeNull();
  });
});

describe("ResultCard official section title", () => {
  it("shows a verified statute section's official title", () => {
    render(
      <ThemeProvider>
        <ResultCard
          item={{
            citation: "Youth Criminal Justice Act, s. 20(1)",
            summary: "Accountability principles for young persons.",
          }}
          type="civil_law"
          verification={{
            status: "verified",
            url: "https://laws-lois.justice.gc.ca/eng/acts/y-1.5/section-20.html",
            title: "Certain proceedings may be taken before justices",
          }}
        />
      </ThemeProvider>,
    );

    expect(
      screen.getByText("Certain proceedings may be taken before justices"),
    ).toBeTruthy();
  });
});
