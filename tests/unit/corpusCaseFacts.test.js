import { describe, expect, it } from "vitest";

import { MASTER_CASE_LAW_DB } from "../../src/lib/caselaw/index.js";

const byCitation = (citation) =>
  MASTER_CASE_LAW_DB.find((c) => c.citation === citation);

// Entries that once described a different case. Each check is a fact from
// the real decision, so the old wrong summary can't come back unnoticed.
describe("corpus entries describe the real decision", () => {
  it("R. v. Mann found marijuana, not break-and-enter evidence, and it was excluded", () => {
    const mann = byCitation("2004 SCC 52");
    expect(mann.title).toBe("R. v. Mann");
    expect(mann.facts).toMatch(/marijuana/);
    expect(mann.facts).not.toMatch(/evidence linked to a break and enter/);
    expect(mann.ratio).toMatch(/excluded/);
  });

  it("R. v. Woods is about 'forthwith', not a s. 1 justification", () => {
    const woods = byCitation("2005 SCC 42");
    expect(woods.title).toBe("R. v. Woods");
    expect(woods.ratio).toMatch(/[Ff]orthwith/);
    expect(woods.ratio).not.toMatch(/s\. 1 of the Charter/);
  });

  it("Smith v. Jones is about preventing future harm, not using a past confession", () => {
    const smith = byCitation("[1999] 1 SCR 455");
    expect(smith.title).toBe("Smith v. Jones");
    expect(smith.facts).toMatch(/psychiatrist/);
    expect(smith.ratio).toMatch(/imminent/);
    expect(smith.ratio).toMatch(/does not decide that a confession to a past crime can be used/);
  });

  it("2016 SCC 13 is R. v. Lloyd, and 2015 SCC 34 is not in the corpus as a mandatory-minimum case", () => {
    expect(byCitation("2016 SCC 13")?.title).toBe("R. v. Lloyd");
    expect(byCitation("2015 SCC 34")).toBeUndefined();
  });
});
