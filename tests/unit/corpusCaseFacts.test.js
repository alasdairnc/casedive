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

  // Found on Dec 28, 2026, reading the 32 leading cases against the judgments.
  it("R. v. Cinous was convicted by the jury, not acquitted", () => {
    const cinous = byCitation("2002 SCC 29");
    expect(cinous.facts).toMatch(/convicted him of second-degree murder/);
    expect(cinous.facts).not.toMatch(/acquitted/);
  });

  it("R. v. Khelawon had five complainants, four of whom had died", () => {
    expect(byCitation("2006 SCC 57").facts).toMatch(/four had died/);
  });

  it("R. v. Ahmad says Ahmad was not entrapped and Williams was", () => {
    expect(byCitation("2020 SCC 11").ratio).toMatch(
      /Ahmad was not entrapped.*Williams was/,
    );
  });

  it("Dunlop and Sylvester ended in acquittals", () => {
    expect(byCitation("[1979] 2 SCR 881").ratio).toMatch(/acquittals/);
  });

  it("R. v. Proulx restored the jail sentence", () => {
    expect(byCitation("2000 SCC 5").ratio).toMatch(
      /jail sentence was restored/,
    );
  });

  it("R. v. Briscoe says the acquittal led to a new trial", () => {
    const briscoe = byCitation("2010 SCC 13");
    expect(briscoe.facts).toMatch(/acquitted at trial/);
    expect(briscoe.ratio).toMatch(/new trial/);
  });

  it("R. v. Ladouceur says the 2026 Luamba decision overturned its s. 1 ruling", () => {
    const ladouceur = byCitation("[1990] 1 SCR 1257");
    expect(ladouceur.ratio).toMatch(/overturned.*2026 SCC 45/);
  });
  it("R. v. Hibbert says why the new trial was ordered", () => {
    const hibbert = byCitation("[1995] 2 SCR 973");
    expect(hibbert.ratio).toMatch(/never told that duress could excuse him even if he had that intent/);
  });

  it("R. v. St-Cloud says he was detained on both public safety and public confidence", () => {
    const stCloud = byCitation("2015 SCC 27");
    expect(stCloud.facts).toMatch(/public safety and to maintain confidence/);
  });
});
