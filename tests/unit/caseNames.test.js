import { describe, expect, it } from "vitest";
import { sameCaseName } from "../../src/lib/caseNames.js";

describe("sameCaseName", () => {
  it.each([
    ["R v Cody", "R. v. Cody"],
    ["M (A) v Ryan", "A.M. v. Ryan"],
    ["R v M (MR)", "R. v. M. (M.R.)"],
    ["Machtinger v HOJ Industries Ltd", "Machtinger v. HOJ Industries Ltd."],
    ["R v Côté", "R. v. Cote"],
  ])("accepts %s as %s", (claimed, actual) => {
    expect(sameCaseName(claimed, actual)).toBe(true);
  });

  it.each([
    ["R v Beaulieu", "Ontario (Attorney General) v. Restoule"],
    ["R v AM", "R. v. Cody"],
    ["Smith v Canada (Attorney General)", "Jones v. Canada (Attorney General)"],
    ["R v", "R. v. Cody"],
    ["", "R. v. Cody"],
  ])("rejects %s as %s", (claimed, actual) => {
    expect(sameCaseName(claimed, actual)).toBe(false);
  });

  it("wants every word of the name when no citation backs it up", () => {
    const claimed = "Honda Canada Inc v Keays";
    expect(sameCaseName(claimed, "Honda v. Other", { strict: true })).toBe(false);
    expect(sameCaseName(claimed, "Honda v. Other")).toBe(true);
    expect(
      sameCaseName(claimed, "Honda Canada Inc. v. Keays", { strict: true }),
    ).toBe(true);
  });
});
