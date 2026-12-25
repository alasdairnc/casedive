import { describe, it, expect } from "vitest";
import { detectCoreIssue } from "../../api/_caseLawRetrieval.js";
import { TEST_SCENARIOS } from "./filterScenarios.js";

/**
 * Unit tests for filter configuration and scoring
 */
describe("Filter Tuning System", () => {
  describe("Core Issue Detection", () => {
    // Where the detector and the label disagree today. Not all are bugs, but
    // impaired_03 looks like one: a breath demand at a roadside stop. Delete a
    // line here when its scenario starts matching.
    const KNOWN_MISMATCHES = {
      impaired_03: "general_criminal",
      charter_s9_01: "charter_search_seizure",
      mixed_01: "domestic_assault",
    };

    it("detects the labelled primary issue of every scenario", () => {
      const mismatches = {};
      for (const { id, scenario, expectedPrimary } of TEST_SCENARIOS) {
        const { primary } = detectCoreIssue(scenario);
        if (primary !== expectedPrimary) mismatches[id] = primary;
      }
      expect(mismatches).toEqual(KNOWN_MISMATCHES);
    });
  });

  describe("Test Scenario Structure", () => {
    it("should have all required fields", () => {
      for (const scenario of TEST_SCENARIOS) {
        expect(scenario).toHaveProperty("id");
        expect(scenario).toHaveProperty("scenario");
        expect(scenario).toHaveProperty("expectedPrimary");
        expect(scenario).toHaveProperty("shouldInclude");
        expect(scenario).toHaveProperty("shouldExclude");
        expect(scenario).toHaveProperty("expectedKeywords");
        expect(scenario).toHaveProperty("minResults");
        expect(scenario).toHaveProperty("maxResults");
      }
    });

    it("should have consistent min/max results", () => {
      for (const scenario of TEST_SCENARIOS) {
        expect(scenario.minResults).toBeLessThanOrEqual(scenario.maxResults);
      }
    });

    it("should have diverse scenario coverage", () => {
      const primaryIssues = new Set(
        TEST_SCENARIOS.map((s) => s.expectedPrimary),
      );
      expect(primaryIssues.size).toBeGreaterThan(5); // At least 5 different issue types
    });
  });
});
