function normalizeScenarioText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const CLASSIFICATION_RULES = [
  {
    classId: "trial_delay",
    pattern:
      /\b(delay|delayed|adjourned|adjournment|crown\s+delay|11\s*b|trial)\b/,
  },
  {
    classId: "break_enter",
    pattern:
      /\b(broke\s+into|break\s+in|break\s+and\s+enter|burglary|home\s+invasion)\b/,
  },
  {
    classId: "mischief",
    pattern: /\b(scratch|scratched|vandal|damage|mischief)\b/,
  },
  {
    classId: "charter_detention",
    pattern: /\b(detain|detention|arrest|charter|search|seizure)\b/,
  },
];

export function classifyScenarioText(value) {
  const normalized = normalizeScenarioText(value);
  if (!normalized) {
    return { classId: "unknown" };
  }

  for (const rule of CLASSIFICATION_RULES) {
    if (rule.pattern.test(normalized)) {
      return { classId: rule.classId };
    }
  }

  return { classId: "general_criminal" };
}
