import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CDSA_RULES,
  anchorStatuteItems,
  YCJA_RULES,
  buildStatuteGrounding,
  checkStatuteCitations,
  detectDrugContext,
  SCHEDULE_I_DRUGS,
  detectYouth,
  isStatuteGroundingEnabled,
} from "../../api/_statuteGrounding.js";
import { buildSystemPrompt } from "../../src/lib/prompts.js";
import { CDSA_SECTIONS } from "../../src/lib/cdsaData.js";
import { YCJA_SECTIONS } from "../../src/lib/ycjaData.js";
import { CRIMINAL_CODE_SECTIONS } from "../../src/lib/criminalCodeData.js";
import { STATUTE_SCENARIOS } from "./statuteGroundingScenarios.js";
import { SUBSECTION_SUMMARIES } from "../../src/lib/statuteSubsections.js";

const originalFlag = process.env.STATUTE_GROUNDING;
beforeEach(() => {
  process.env.STATUTE_GROUNDING = "on";
});
afterEach(() => {
  if (originalFlag === undefined) delete process.env.STATUTE_GROUNDING;
  else process.env.STATUTE_GROUNDING = originalFlag;
});

describe("flag", () => {
  it("is off unless STATUTE_GROUNDING is exactly 'on'", () => {
    delete process.env.STATUTE_GROUNDING;
    expect(isStatuteGroundingEnabled()).toBe(false);
    process.env.STATUTE_GROUNDING = "true";
    expect(isStatuteGroundingEnabled()).toBe(false);
    process.env.STATUTE_GROUNDING = "on";
    expect(isStatuteGroundingEnabled()).toBe(true);
  });

  it("returns nothing when off, even for a youth drug scenario", () => {
    delete process.env.STATUTE_GROUNDING;
    expect(
      buildStatuteGrounding("A 15-year-old was caught with cocaine."),
    ).toBeNull();
  });

  it("returns nothing when civil_law is filtered out", () => {
    expect(
      buildStatuteGrounding("A 15-year-old was caught with cocaine.", {
        lawTypes: { civil_law: false },
      }),
    ).toBeNull();
  });
});

describe("detectYouth", () => {
  it.each([
    ["A 15-year-old stole a bike", true],
    ["He was 16 when it happened", true],
    ["aged 14", true],
    ["a 13 year old girl", true],
    ["I'm 17 and was arrested", true],
    ["a young offender", true],
    ["a teenager", true],
    ["under 18", true],
    ["A 25-year-old stole a bike", false],
    ["My 15-year-old car was stolen", false],
    ["a 12-year-old furnace", false],
    ["The speed limit was 50 and I was doing 15 over", false],
    ["He was 15 minutes late", false],
    ["It was 15 degrees out", false],
    ["I punched someone and they had minor injuries", false],
    ["a minor traffic stop", false],
    ["I was 15 over the limit", false],
    ["There were 15 of us at the party", false],
    ["The speed limit was 16", false],
    ["She was 16 when it happened", true],
    ["The accused was 15 at the time", true],
    ["My fifteen-year-old was charged with theft", true],
    ["a Sixteen year old girl", true],
    ["He was seventeen when it happened", true],
    ["aged thirteen", true],
    ["under the age of eighteen", true],
    ["A twenty-five-year-old stole a bike", false],
    ["My fifteen-year-old car was stolen", false],
    ["He was fifteen minutes late", false],
    ["I waited under eighteen months for a trial", false],
    ["I waited under 18 months for a trial", false],
    ["I got a fifteen-year sentence", false],
  ])("%s -> %s", (text, expected) => {
    expect(detectYouth(text).detected).toBe(expected);
  });

  it("marks a scenario with both a youth and an adult age as ambiguous", () => {
    expect(detectYouth("He is 19 now but was 16 at the time").ambiguous).toBe(
      true,
    );
    expect(detectYouth("A 15-year-old stole a bike").ambiguous).toBe(false);
    expect(
      detectYouth("A thirty-five-year-old hit a fifteen-year-old").ambiguous,
    ).toBe(true);
    expect(
      detectYouth("My fifteen-year-old owes me; I was fifty thousand short")
        .ambiguous,
    ).toBe(false);
  });

  it("treats an under-12 age as outside the YCJA", () => {
    const y = detectYouth("An 8-year-old pushed another child");
    expect(y.detected).toBe(false);
    expect(y.underTwelve).toBe(true);
    expect(detectYouth("An eight-year-old pushed him").underTwelve).toBe(true);
    // Small number words are usually counts, not ages.
    expect(detectYouth("They were two men in a van").underTwelve).toBe(false);
    expect(detectYouth("I was one hundred percent sure").underTwelve).toBe(
      false,
    );
  });

  it("does not flag under-12 when an adult age is also named", () => {
    expect(
      detectYouth("A 30-year-old hit an 8-year-old child").underTwelve,
    ).toBe(false);
  });
});

describe("detectDrugContext", () => {
  it("separates cannabis from CDSA drugs", () => {
    expect(detectDrugContext("selling weed").cannabisOnly).toBe(true);
    expect(detectDrugContext("selling weed and cocaine").cannabisOnly).toBe(
      false,
    );
    expect(detectDrugContext("a fentanyl trafficking charge").detected).toBe(
      true,
    );
  });

  it("does not read speed or ordinary words as drugs", () => {
    for (const t of [
      "a rock put a crack in my windshield",
      "police found no drugs in the car",
      "I have never sold drugs",
      "the speed limit was 50",
      "I was in a lab at school",
      "he came on a scale of one to ten",
      "I produced my licence",
    ]) {
      expect(detectDrugContext(t).detected, t).toBe(false);
    }
  });
});

describe("rule integrity", () => {
  // Every section a rule offers must be a real, independently verified,
  // in-force provision, not a schedule. This is what keeps the grounding from
  // handing the model a bad citation.
  const cases = [
    ["CDSA", CDSA_SECTIONS, CDSA_RULES],
    ["YCJA", YCJA_SECTIONS, YCJA_RULES],
  ];
  for (const [act, map, rules] of cases) {
    for (const rule of rules) {
      for (const num of rule.sections) {
        it(`${rule.id} -> ${act} s. ${num} exists and is verified`, () => {
          const entry = map.get(num);
          expect(entry, `${act} s. ${num} missing`).toBeDefined();
          expect(entry.kind).not.toBe("schedule");
          expect(entry.summarySource).toBe("verified");
          expect(entry.title).not.toMatch(/repealed/i);
          expect(entry.summary.length).toBeGreaterThan(40);
          expect(entry.url).toMatch(/^https:\/\/laws-lois\.justice\.gc\.ca\//);
        });
      }
    }
  }

  it("the under-12 hint cites a Criminal Code section that exists (s. 13)", () => {
    expect(CRIMINAL_CODE_SECTIONS.get("13")).toBeDefined();
  });

  it("CDSA Schedule II lists only synthetic cannabinoids, so cannabis stays out of the CDSA", () => {
    const items = CDSA_SECTIONS.get("Schedule II").scheduleItems;
    const top = items.filter((i) => i.d === 0);
    expect(top).toHaveLength(1);
    expect(top[0].t).toMatch(/^Synthetic cannabinoid receptor type 1 agonists/);
    for (const it of items) {
      expect(it.t).not.toMatch(/\b(cannabis|marihuana|marijuana)\b/i);
    }
  });
});

describe("eval scenarios (offline)", () => {
  for (const sc of STATUTE_SCENARIOS) {
    it(sc.id, () => {
      const g = buildStatuteGrounding(sc.scenario);
      if (sc.expectNull) {
        expect(g).toBeNull();
        return;
      }
      expect(g, "expected grounding").not.toBeNull();
      const cites = g.candidates.map((c) => c.citation);
      for (const c of sc.include || []) expect(cites).toContain(c);
      for (const c of sc.exclude || []) expect(cites).not.toContain(c);
      if (sc.youth !== undefined) expect(g.meta.youth).toBe(sc.youth);
      if (sc.youthAmbiguous !== undefined) {
        expect(g.meta.youthAmbiguous).toBe(sc.youthAmbiguous);
      }
      if (sc.cdsa !== undefined) expect(g.meta.cdsa).toBe(sc.cdsa);
      if (sc.cannabisOnly !== undefined) {
        expect(g.meta.cannabisOnly).toBe(sc.cannabisOnly);
      }
      if (sc.hint) expect(g.hints.join(" ")).toContain(sc.hint);
    });
  }

  it("caps candidates and gives each a real title, summary and url", () => {
    const g = buildStatuteGrounding(
      "A 16-year-old was arrested and held in custody before trial, then pleaded guilty to selling fentanyl. His name was posted on social media.",
    );
    expect(g.candidates.length).toBeLessThanOrEqual(10);
    // The charge survives the cap: YCJA procedure alone has 13 sections here.
    const cites = g.candidates.map((c) => c.citation);
    expect(cites.slice(0, 3)).toEqual(["CDSA s. 5", "CDSA s. 4", "CDSA s. 10"]);
    for (const c of g.candidates) {
      expect(c.title).toBeTruthy();
      expect(c.summary.length).toBeGreaterThan(20);
      expect(c.summary.length).toBeLessThanOrEqual(301);
      expect(c.url).toMatch(/^https:/);
    }
  });
});

describe("buildSystemPrompt hints", () => {
  it("is byte-identical with no hints", () => {
    const base = buildSystemPrompt({});
    expect(buildSystemPrompt({}, {})).toBe(base);
    expect(buildSystemPrompt({}, { statuteHints: [] })).toBe(base);
    expect(buildSystemPrompt({}, { statuteHints: undefined })).toBe(base);
    expect(base).not.toContain("statute_db");
  });

  it("adds the hints right after the civil_law rule and nothing else", () => {
    const base = buildSystemPrompt({});
    const withHints = buildSystemPrompt(
      {},
      { statuteHints: ["HINT ONE", "HINT TWO"] },
    );
    expect(withHints).toContain(
      "- For civil_law: cite specific statutes with section numbers.\n  - HINT ONE\n  - HINT TWO\n- For charter:",
    );
    expect(withHints.replace("\n  - HINT ONE\n  - HINT TWO", "")).toBe(base);
  });
});

describe("checkStatuteCitations", () => {
  const run = (citations) => {
    const result = {
      civil_law: citations.map((citation) => ({ citation, summary: "x" })),
    };
    const check = checkStatuteCitations(result);
    return { kept: result.civil_law.map((i) => i.citation), check };
  };

  it("keeps real sections in the usual formats", () => {
    const real = [
      "CDSA s. 5",
      "CDSA s. 5(1)",
      "CDSA s. 5.",
      "YCJA s. 38.",
      "CDSA, s. 4",
      "Controlled Drugs and Substances Act, s. 5",
      "CDSA s. 10.2",
      "YCJA s. 38",
      "Youth Criminal Justice Act, s. 42",
      "YCJA ss. 4",
      "CDSA Schedule I",
      "YCJA Schedule",
    ];
    const { kept, check } = run(real);
    expect(kept).toEqual(real);
    expect(check.dropped).toEqual([]);
    expect(check.verified).toBe(real.length);
  });

  it("drops a section that does not exist in the Act", () => {
    const { kept, check } = run([
      "CDSA s. 999",
      "YCJA s. 999",
      "CDSA s. 5",
      "CDSA Schedule XII",
    ]);
    expect(kept).toEqual(["CDSA s. 5"]);
    expect(check.dropped).toEqual([
      "CDSA s. 999",
      "YCJA s. 999",
      "CDSA Schedule XII",
    ]);
  });

  it("leaves other statutes and unparseable CDSA mentions alone", () => {
    const other = [
      "Criminal Code s. 5",
      "Highway Traffic Act s. 128",
      "CDSA",
      "Cannabis Act s. 8",
    ];
    const { kept, check } = run(other);
    expect(kept).toEqual(other);
    expect(check.checked).toBe(0);
  });

  it("tolerates a missing or malformed civil_law", () => {
    expect(checkStatuteCitations({}).checked).toBe(0);
    expect(checkStatuteCitations({ civil_law: "nope" }).checked).toBe(0);
    expect(checkStatuteCitations(null).checked).toBe(0);
    const r = { civil_law: [null, { citation: 5 }, {}] };
    checkStatuteCitations(r);
    expect(r.civil_law).toHaveLength(3);
  });
});

describe("cards for a named Schedule I drug", () => {
  const card = (citation, scenario) => {
    const result = { civil_law: [{ citation, summary: "model words" }] };
    anchorStatuteItems(result, scenario);
    return result.civil_law[0];
  };

  it("lists only drugs the Act's own Schedule I names", () => {
    const schedule = JSON.stringify(
      CDSA_SECTIONS.get("Schedule I").scheduleItems,
    ).toLowerCase();
    for (const [name] of SCHEDULE_I_DRUGS) {
      expect(schedule).toContain(name.toLowerCase());
    }
  });

  it("answers for cocaine and leaves out the other schedules", () => {
    const five = card("CDSA s. 5(2)", "Police found cocaine and a scale.");
    expect(five.summary).toBe(
      "Bans possessing a controlled substance for the purpose of trafficking. Cocaine is in Schedule I, so the maximum is life imprisonment.",
    );
    expect(five.offence).toEqual({
      severity: "Indictable",
      maxPenalty: "Life imprisonment",
    });
    const four = card(
      "Controlled Drugs and Substances Act, SC 1996, c 19, s. 4(1)",
      "He had fentanyl and crystal meth.",
    );
    expect(four.summary).toContain(
      "Fentanyl and methamphetamine are in Schedule I, so the maximum is 7 years",
    );
    expect(four.summary).not.toMatch(/prescription|Schedule II/);
    expect(card("CDSA s. 4", "He had cocaine.").offence.maxPenalty).toMatch(
      /^7 years/,
    );
  });

  // The shortened text is written by hand, so check it against the full one.
  it("matches the verified summaries it was shortened from", () => {
    for (const num of ["5", "6", "7"]) {
      expect(CDSA_SECTIONS.get(num).summary).toContain(
        "For Schedule I or II substances the maximum is life imprisonment.",
      );
    }
    const possession = CDSA_SECTIONS.get("4").summary;
    expect(possession).toContain("Schedule I substance carries up to 7 years");
    expect(possession).toContain(
      "a fine of up to $1,000 or 6 months for a first offence and up to $2,000 or 1 year",
    );
  });

  it.each([
    ["another drug is named too", "CDSA s. 5(2)", "cocaine and LSD"],
    ["pills could be anything", "CDSA s. 5(2)", "cocaine and pills"],
    ["the drug is denied", "CDSA s. 5(2)", "They found no cocaine."],
    ["no drug is named", "CDSA s. 5(2)", "He was selling drugs."],
    ["it isn't a drug offence", "CDSA s. 10", "He sold cocaine."],
    ["it's another part of s. 4", "CDSA s. 4(2)", "He had cocaine."],
  ])("keeps the full text when %s", (_why, citation, scenario) => {
    expect(card(citation, scenario)).not.toHaveProperty("offence");
  });
});

describe("anchorStatuteItems", () => {
  const item = (citation) => ({
    citation,
    summary: "model words",
    matched_section: "the model application, with an invented consequence",
  });

  it("puts the verified section text on CDSA and YCJA items and drops the application line", () => {
    const result = { civil_law: [item("YCJA s. 26"), item("CDSA s. 10.2")] };
    expect(anchorStatuteItems(result)).toBe(2);
    const [ycja, cdsa] = result.civil_law;
    expect(ycja.summary).toMatch(
      /^If a young person is arrested and detained pending court/,
    );
    expect(CDSA_SECTIONS.get("10.2").summary).toContain(
      cdsa.summary.slice(0, 60),
    );
    expect(ycja).not.toHaveProperty("matched_section");
    expect(cdsa).not.toHaveProperty("matched_section");
    expect(ycja.citation).toBe("YCJA s. 26");
  });

  it("anchors subsection, trailing-period and full-Act-name citations", () => {
    const result = {
      civil_law: [
        item("CDSA s. 4(1)"),
        item("Youth Criminal Justice Act, s. 146"),
        item("YCJA s. 38."),
      ],
    };
    expect(anchorStatuteItems(result)).toBe(3);
    for (const i of result.civil_law) {
      expect(i.summary).not.toBe("model words");
      expect(i).not.toHaveProperty("matched_section");
    }
  });

  it("keeps the lead short and starting at the start of the section", () => {
    const result = { civil_law: [item("YCJA s. 146")] };
    anchorStatuteItems(result);
    expect(result.civil_law[0].summary.length).toBeLessThanOrEqual(501);
    expect(result.civil_law[0].summary).toMatch(
      /^The general law on admissibility of statements applies/,
    );
  });

  it("gives a cited subsection its own summary, not the section's lead", () => {
    const result = {
      civil_law: [item("CDSA s. 11(7)"), item("YCJA s. 146(2)(b)")],
    };
    expect(anchorStatuteItems(result)).toBe(2);
    const [search, statement] = result.civil_law;
    expect(search.summary).toBe(SUBSECTION_SUMMARIES.CDSA["11(7)"]);
    expect(search.summary).toMatch(/without a warrant/);
    expect(search.summary).toMatch(/exigent/);
    expect(statement.summary).toBe(SUBSECTION_SUMMARIES.YCJA["146(2)"]);
    expect(search.summary_source).toBe("checked");
  });

  it("holds subsection summaries only for real, verified sections", () => {
    const maps = { CDSA: CDSA_SECTIONS, YCJA: YCJA_SECTIONS };
    for (const [act, entries] of Object.entries(SUBSECTION_SUMMARIES)) {
      for (const [key, text] of Object.entries(entries)) {
        const [, num] = key.match(/^(\d+(?:\.\d+)?)\(\d+\)$/) || [];
        expect(num, `${act} ${key}`).toBeTruthy();
        expect(maps[act].get(num)?.summarySource).toBe("verified");
        expect(text.length).toBeGreaterThan(40);
      }
    }
  });

  it("shows the whole section summary for a later subsection with none of its own", () => {
    const result = { civil_law: [item("YCJA s. 42(2)")] };
    anchorStatuteItems(result);
    expect(result.civil_law[0].summary).toBe(
      YCJA_SECTIONS.get("42").summary.replace(/\s+/g, " ").trim(),
    );
  });

  it("keeps the section lead for a plain section or its first subsection", () => {
    for (const citation of ["CDSA s. 11", "YCJA s. 38(1)"]) {
      const result = { civil_law: [item(citation)] };
      anchorStatuteItems(result);
      expect(result.civil_law[0].summary.length).toBeLessThanOrEqual(501);
    }
  });

  it("leaves other statutes, schedules, unknown sections and unparseable items as written", () => {
    const original = [
      item("Criminal Code s. 5"),
      item("Highway Traffic Act s. 128"),
      item("CDSA Schedule I"),
      item("CDSA s. 999"),
      item("CDSA"),
    ];
    const result = { civil_law: original.map((i) => ({ ...i })) };
    expect(anchorStatuteItems(result)).toBe(0);
    expect(result.civil_law).toEqual(original);
  });

  it("tolerates a missing or malformed civil_law", () => {
    expect(anchorStatuteItems({})).toBe(0);
    expect(anchorStatuteItems(null)).toBe(0);
    expect(anchorStatuteItems({ civil_law: [null, {}, { citation: 5 }] })).toBe(
      0,
    );
  });
});

describe("anchored text keeps what matters", () => {
  const all = [
    ["CDSA", CDSA_SECTIONS, CDSA_RULES],
    ["YCJA", YCJA_SECTIONS, YCJA_RULES],
  ];
  for (const [act, map, rules] of all) {
    for (const num of new Set(rules.flatMap((r) => r.sections))) {
      it(`${act} s. ${num}: a long section keeps at least half the lead`, () => {
        const full = map.get(num).summary;
        const result = { civil_law: [{ citation: `${act} s. ${num}` }] };
        anchorStatuteItems(result);
        const text = result.civil_law[0].summary;
        if (full.length <= 500) {
          expect(text).toBe(full);
        } else {
          expect(text.length).toBeGreaterThanOrEqual(250);
          expect(text.length).toBeLessThanOrEqual(501);
        }
        // Whatever is shown is the start of the verified text, never a rewrite.
        expect(full.replace(/\s+/g, " ")).toContain(text.replace(/…$/, ""));
      });
    }
  }

  it("YCJA s. 146 keeps its mandatory conditions, not just the opening generality", () => {
    const result = { civil_law: [{ citation: "YCJA s. 146" }] };
    anchorStatuteItems(result);
    expect(result.civil_law[0].summary).toMatch(
      /admissible against the young person only if it was voluntary/,
    );
    expect(result.civil_law[0].summary).toMatch(/explained/);
  });
});
