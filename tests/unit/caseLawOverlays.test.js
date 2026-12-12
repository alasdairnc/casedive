import { describe, expect, it } from "vitest";

import {
  __testables,
  corpusForScenario,
  detectCoreIssue,
  isPartyLiabilityCase,
  retrieveVerifiedCaseLaw,
  scenarioAllowsEntry,
  scenarioRaisesPartyLiability,
  scenarioRaisesSelfDefence,
} from "../../api/_caseLawRetrieval.js";
import { normalizeFilters } from "../../api/_filters.js";
import { MASTER_CASE_LAW_DB } from "../../src/lib/caselaw/index.js";

const byTitle = (title) => MASTER_CASE_LAW_DB.find((c) => c.title === title);
const titlesFor = (scenario) => corpusForScenario(scenario).map((c) => c.title);

describe("self-defence overlay", () => {
  it("reads force used against an intruder as an assault question with self-defence", () => {
    const issue = detectCoreIssue(
      "A man broke into my home at night and I hit him with a bat. Am I guilty of assault?",
    );
    expect(issue.primary).toBe("assault_bodily_harm");
    expect(issue.allowed.has("self-defence")).toBe(true);
  });

  it("leaves a break-in with no force by the person asking as break and enter", () => {
    expect(
      detectCoreIssue("Someone broke into my house while I was away.").primary,
    ).toBe("break_and_enter");
    expect(detectCoreIssue("I broke into a house and took a TV.").primary).toBe(
      "break_and_enter",
    );
  });

  it("needs both a threat and force by the person asking", () => {
    expect(scenarioRaisesSelfDefence("He attacked me and I punched him.")).toBe(
      true,
    );
    expect(scenarioRaisesSelfDefence("I punched a guy at a bar.")).toBe(false);
    expect(scenarioRaisesSelfDefence("Can I claim self-defence?")).toBe(true);
  });
});

describe("party liability overlay", () => {
  it("spots the person asking as a party", () => {
    expect(
      scenarioRaisesPartyLiability(
        "I drove the getaway car for a robbery but never went inside the store.",
      ),
    ).toBe(true);
    expect(
      scenarioRaisesPartyLiability(
        "My friends beat up a guy. I never touched him.",
      ),
    ).toBe(true);
    expect(
      scenarioRaisesPartyLiability(
        "The vice-principal searched my son with a police officer standing there.",
      ),
    ).toBe(false);
    expect(scenarioRaisesPartyLiability("I robbed a store.")).toBe(false);
  });

  it("recognises party-liability cases", () => {
    expect(isPartyLiabilityCase(byTitle("R. v. Briscoe"))).toBe(true);
    expect(
      isPartyLiabilityCase(byTitle("Dunlop and Sylvester v. The Queen")),
    ).toBe(true);
    expect(isPartyLiabilityCase(byTitle("R. v. Jordan"))).toBe(false);
  });
});

describe("sexual assault detection", () => {
  it("does not read every complainant as a sexual assault complainant", () => {
    expect(
      detectCoreIssue(
        "The complainant died before my assault trial. Can the Crown play her videotaped police statement?",
      ).primary,
    ).not.toBe("sexual_assault");
  });

  it("still reads complainant plus consent as sexual assault", () => {
    expect(
      detectCoreIssue(
        "The complainant says she did not consent and I'm charged with assault.",
      ).primary,
    ).toBe("sexual_assault");
  });
});

describe("fact-gated cases", () => {
  it("offers a drug-dog case only when a dog is mentioned", () => {
    expect(
      titlesFor("Police searched my backpack at the bus station."),
    ).not.toContain("R. v. Kang-Brown");
    expect(
      titlesFor("A police dog sniffed my backpack at the bus station."),
    ).toContain("R. v. Kang-Brown");
  });

  it("needs every word group for a multi-part gate", () => {
    expect(titlesFor("Police made me take a breathalyzer.")).not.toContain(
      "R. v. Therens",
    );
    expect(
      titlesFor(
        "Police made me take a breathalyzer and would not let me call a lawyer.",
      ),
    ).toContain("R. v. Therens");
    expect(titlesFor("The city towed my car for a parade.")).not.toContain(
      "R. v. Caslake",
    );
  });

  it("applies the same gate to a single entry", () => {
    const therens = byTitle("R. v. Therens");
    expect(
      scenarioAllowsEntry(
        "I was stopped at a checkpoint and asked for a breath test.",
        therens,
      ),
    ).toBe(false);
  });

  it("drops a gated case the model names when the facts are missing", async () => {
    const { cases } = await retrieveVerifiedCaseLaw({
      scenario:
        "It's my word against the complainant's. How does the judge decide who to believe?",
      filters: normalizeFilters({}),
      aiSuggestions: [],
      aiCaseLaw: [{ citation: "[1991] 2 SCR 577", title: "R. v. Seaboyer" }],
      landmarkMatches: [],
      criminalCode: [],
      civilLaw: [],
      apiKey: "",
      maxResults: 10,
    });
    expect(cases.map((c) => c.title)).not.toContain("R. v. Seaboyer");
  });
});

describe("local fallback", () => {
  it("shows nothing rather than an unrelated first corpus row", () => {
    const out = __testables.buildLocalFallbackCandidates({
      scenario: "Someone stole the zxqv from my qwerty.",
      maxResults: 3,
    });
    expect(out.map((c) => c.title)).not.toContain("R. v. Jordan");
  });
});
