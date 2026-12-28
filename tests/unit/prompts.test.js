import { describe, it, expect } from "vitest";
import { buildSystemPrompt } from "../../src/lib/prompts.js";

describe("buildSystemPrompt", () => {
  it("includes the CaseDive persona", () => {
    expect(buildSystemPrompt()).toContain("CaseDive");
  });

  it("includes the untrusted input warning", () => {
    expect(buildSystemPrompt()).toContain("<user_input>");
    expect(buildSystemPrompt()).toContain("<reference_context>");
    expect(buildSystemPrompt()).toContain("<external_content>");
    expect(buildSystemPrompt()).toContain("UNTRUSTED");
  });

  it("instructs JSON-only response", () => {
    expect(buildSystemPrompt()).toContain("ONLY with a JSON object");
  });

  it("enforces structured canlii suggestion label requirements", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("label");
    expect(prompt).toContain("issue + statutory anchor");
    expect(prompt).toContain(
      "Being stopped by police without a good reason (Charter s. 9)",
    );
  });

  it("requires canlii term to include issue, statutory anchor, and doctrinal phrase", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("term");
    expect(prompt).toContain("issue phrase");
    expect(prompt).toContain("statutory anchor token");
    expect(prompt).toContain("doctrinal phrase");
    expect(prompt).toContain("reasonable grounds");
    expect(prompt).toContain("informational duty");
  });

  it("includes anti-noise examples for weak suggestion terms", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("Avoid noisy/generic query fragments");
    expect(prompt).toContain("what are my rights");
    expect(prompt).toContain("criminal law case");
  });

  it("includes scenario-specific boolean templates for common categories", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("Impaired driving");
    expect(prompt).toContain("Charter counsel");
    expect(prompt).toContain("Drug trafficking");
    expect(prompt).toContain("Assault with weapon");
    expect(prompt).toContain('"CDSA s. 5"');
    expect(prompt).toContain('"s. 267"');
  });

  it("asks for the charge already laid first, and a line break per point", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("list an offence already charged first");
    expect(prompt).toContain('"charge_status"');
    expect(prompt).toContain("(\\n)");
  });

  // ── Jurisdiction filter ────────────────────────────────────────────────────

  it("injects known jurisdiction with court codes", () => {
    const prompt = buildSystemPrompt({ jurisdiction: "Ontario" });
    expect(prompt).toContain("Ontario");
    expect(prompt).toContain("ONCA");
    expect(prompt).toContain("ONSC");
  });

  it("injects jurisdiction without court codes for unknown province", () => {
    const prompt = buildSystemPrompt({ jurisdiction: "Yukon" });
    expect(prompt).toContain("Yukon");
    // Should not add court codes since it's not in the map
    expect(prompt).not.toContain("YKCA"); // not injected by prompts.js for Yukon (not in JURISDICTION_COURTS)
  });

  it("does not inject jurisdiction filter when value is 'all'", () => {
    const prompt = buildSystemPrompt({ jurisdiction: "all" });
    expect(prompt).not.toContain("Focus on cases from");
  });

  // ── Court level filter ─────────────────────────────────────────────────────

  it("injects court level for scc", () => {
    const prompt = buildSystemPrompt({ courtLevel: "scc" });
    expect(prompt).toContain("Supreme Court of Canada");
  });

  it("injects court level for appeal", () => {
    const prompt = buildSystemPrompt({ courtLevel: "appeal" });
    expect(prompt).toContain("Courts of Appeal");
  });

  it("does not inject court level filter when value is 'all'", () => {
    const prompt = buildSystemPrompt({ courtLevel: "all" });
    expect(prompt).not.toContain("Prioritize cases from");
  });

  // ── Date range filter ──────────────────────────────────────────────────────

  it("injects 5-year date range", () => {
    const prompt = buildSystemPrompt({ dateRange: "5" });
    expect(prompt).toContain("last 5 years");
  });

  it("injects 10-year date range", () => {
    const prompt = buildSystemPrompt({ dateRange: "10" });
    expect(prompt).toContain("last 10 years");
  });

  it("injects 20-year date range", () => {
    const prompt = buildSystemPrompt({ dateRange: "20" });
    expect(prompt).toContain("last 20 years");
  });

  it("does not inject date range for 'all'", () => {
    const prompt = buildSystemPrompt({ dateRange: "all" });
    expect(prompt).not.toContain("last");
  });

  // ── Law type filter ────────────────────────────────────────────────────────

  it("injects law type restrictions when some types are disabled", () => {
    const prompt = buildSystemPrompt({
      lawTypes: {
        criminal_code: true,
        case_law: false,
        civil_law: false,
        charter: true,
      },
    });
    expect(prompt).toContain(
      "Only include results for: Criminal Code sections, Charter rights implications.",
    );
    expect(prompt).toContain(
      "Do NOT include case law or civil law and provincial offences.",
    );
  });

  it("does not inject law type instructions when all types are enabled", () => {
    const prompt = buildSystemPrompt({
      lawTypes: {
        criminal_code: true,
        case_law: true,
        civil_law: true,
        charter: true,
      },
    });
    expect(prompt).not.toContain("Only include results for");
  });

  it("does not inject law type instructions when lawTypes is absent", () => {
    const prompt = buildSystemPrompt({});
    expect(prompt).not.toContain("Only include results for");
  });

  // ── Combined filters ───────────────────────────────────────────────────────

  it("combines jurisdiction, court level, and date range", () => {
    const prompt = buildSystemPrompt({
      jurisdiction: "British Columbia",
      courtLevel: "appeal",
      dateRange: "10",
    });
    expect(prompt).toContain("British Columbia");
    expect(prompt).toContain("BCCA");
    expect(prompt).toContain("Courts of Appeal");
    expect(prompt).toContain("last 10 years");
  });
});

describe("assault sections", () => {
  // The backup model called a knife threat in a robbery, with nobody hurt,
  // aggravated assault, and gave robbery a 14-year maximum. s. 344(1) is life.
  it("keeps threats out of s. 268 and gives robbery its real maximum", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("with nobody hurt, is never s. 268");
    expect(prompt).toContain("The maximum for robbery is life in prison");
  });

  it("tells s. 267(b) and s. 268 apart", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("s. 267(b) is assault causing bodily harm");
    expect(prompt).toContain("s. 268(1) is aggravated assault");
  });

  // It called a bystander's friend's punch "aggravated" because of a broken jaw
  // (4 of 5 answers, Dec 2026).
  it("keeps a broken bone on its own under s. 267(b)", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toMatch(
      /A broken bone on its own, .* is bodily harm: cite s\. 267\(b\) for it, not s\. 268/,
    );
    expect(prompt).toContain("unless the scenario says more");
  });
});

describe("party liability", () => {
  const prompt = buildSystemPrompt();

  it("says helping or encouraging can make someone guilty under s. 21", () => {
    expect(prompt).toMatch(
      /under s\. 21, a person who does something for the purpose of helping .* or who intentionally encourages them .* can be guilty of that offence as a party/,
    );
    expect(prompt).toContain(
      "the Crown need not always prove who struck which blow",
    );
  });

  it("gives the right paragraph for helping and for encouraging", () => {
    expect(prompt).toContain(
      "Cite s. 21(1)(b) for helping and s. 21(1)(c) for encouraging",
    );
  });

  // It once made up "s. 21(2)(b)", and was then told never to cite s. 21(2).
  it("allows s. 21(2) only for a shared plan, with its limit for murder", () => {
    expect(prompt).toMatch(
      /Cite s\. 21\(2\) only when .* agreed to carry out a crime together/,
    );
    expect(prompt).toContain("s. 21(2) has no lettered paragraphs");
    expect(prompt).toContain(
      'For murder or attempted murder, "ought to have known" is not enough',
    );
  });

  it("ties helping by failing to act to a duty to act", () => {
    expect(prompt).toMatch(
      /Deliberately failing to act in order to help .* mainly for someone with a duty to act/,
    );
  });

  it("keeps mere presence and lone offenders out of it", () => {
    expect(prompt).toContain(
      "Being there, or not stepping in, without more, is generally not enough",
    );
    expect(prompt).toContain(
      "If one person acted alone, do not mention s. 21 or parties",
    );
  });

  it("lets the analysis name s. 21 beside the assault sections", () => {
    expect(prompt).toContain("s. 21 may be named there too");
  });
});
