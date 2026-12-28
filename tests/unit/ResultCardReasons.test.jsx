// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ResultCard from "../../src/components/ResultCard.jsx";
import { ThemeProvider } from "../../src/lib/ThemeContext.jsx";

const show = (props) =>
  render(
    <ThemeProvider>
      <ResultCard {...props} />
    </ThemeProvider>,
  );
const before = (a, b) =>
  Boolean(
    screen.getByText(a).compareDocumentPosition(screen.getByText(b)) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  );

describe("what a result card says about itself", () => {
  it("opens a case with its plain reason, then the holding and the source", () => {
    show({
      type: "case_law",
      item: {
        citation: "2020 SCC 1",
        title: "R v Example",
        summary: "The holding.",
        why: "About bail rules.",
        source_note: "From an unofficial copy.",
        matched_content: "Landmark Case Law Database",
      },
    });
    expect(before("Why it matched", "What the court decided")).toBe(true);
    expect(before("About bail rules.", "The holding.")).toBe(true);
    expect(screen.getByText("From an unofficial copy.")).toBeTruthy();
    expect(screen.queryByText(/Landmark Case Law/)).toBeNull();
  });

  const section = { citation: "s. 267(b)", summary: "A worse charge." };

  it("says a charge isn't the one laid only when someone named theirs", () => {
    const item = { ...section, charge_status: "possible" };
    const { unmount } = show({ type: "criminal_code", item });
    expect(screen.queryByText(/not charged/)).toBeNull();
    unmount();
    show({ type: "criminal_code", item, chargeNamed: true });
    expect(screen.getByText("Possible, but not charged")).toBeTruthy();
  });

  it("tells AI text from the checked wording", () => {
    const { unmount } = show({ type: "criminal_code", item: section });
    expect(screen.getByText("AI explanation")).toBeTruthy();
    unmount();
    show({ type: "charter", item: { ...section, summary_source: "checked" } });
    expect(screen.getByText("What the section says")).toBeTruthy();
  });

  it("gives the penalty for the drug that was named", () => {
    show({
      type: "civil_law",
      item: {
        citation: "CDSA s. 5(2)",
        offence: { severity: "Indictable", maxPenalty: "Life imprisonment" },
      },
      verification: {
        status: "verified",
        url: "https://laws-lois.justice.gc.ca/eng/acts/c-38.8/section-5.html",
        severity: "Hybrid",
        maxPenalty: "Varies by circumstances; up to life imprisonment",
      },
    });
    expect(screen.getByText("Life imprisonment")).toBeTruthy();
    expect(screen.queryByText(/Depends on which drug/)).toBeNull();
  });
});
