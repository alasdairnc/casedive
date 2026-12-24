// Comparing case names. A wrong match puts the wrong decision in front of
// someone, so anything unclear counts as "not the same case".

const CROWN = new Set([
  "r", "regina", "rex", "queen", "king", "the", "her", "his", "majesty",
  "la", "reine", "roi", "le",
]);
const FILLER = new Set([
  "and", "of", "for", "the", "inc", "ltd", "limited", "corp", "corporation",
  "company", "re", "reference", "et", "al",
]);
// Too common in party names to tell two cases apart on their own.
const COMMON = new Set([
  "canada", "attorney", "general", "minister", "city", "ontario", "british",
  "columbia", "quebec", "alberta", "manitoba", "nova", "scotia", "commission",
  "justice",
]);

/** The words of each party, with a Crown party ("R", "The Queen") left empty. */
function partySides(name) {
  const text = String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`]/g, "");
  // Only the first "v" separates the parties: "R v V(K)" has a party called V.
  const versus = text.match(/^(.*?\S)\s+v\b\.?\s+(.*)$/);
  return (versus ? [versus[1], versus[2]] : [text])
    .map((side) => side.replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean))
    .map((side) => (side.every((w) => CROWN.has(w)) ? [] : side));
}

const sortedLetters = (words) => words.join("").split("").sort().join("");

/**
 * For names made only of initials or very short surnames ("R v AM", "R v Ng").
 * Letter order is ignored because "M(A)" and "A.M." are the same person.
 * Returns null when the claimed name holds nothing to compare.
 */
export function shortNamesMatch(claimed, actual) {
  const claimedSides = partySides(claimed).filter((side) => side.length > 0);
  if (claimedSides.length === 0) return null;
  const actualSides = partySides(actual);
  const actualLetters = new Set(actualSides.map(sortedLetters));
  const actualWords = new Set(actualSides.flat());
  return claimedSides.some(
    (side) =>
      actualLetters.has(sortedLetters(side)) ||
      side.every((w) => w.length > 1 && actualWords.has(w)),
  );
}

/**
 * Whether two names are the same case. `strict` is for name searches, where no
 * citation backs the match up: every significant word claimed has to be there.
 */
export function sameCaseName(claimed, actual, { strict = false } = {}) {
  const significant = (sides) =>
    sides.flat().filter((w) => w.length > 2 && !FILLER.has(w));
  const a = partySides(claimed);
  const b = partySides(actual);
  if (a.flat().length === 0 || b.flat().length === 0) return false;
  const wanted = significant(a);
  const have = new Set(significant(b));
  if (wanted.length === 0 || have.size === 0) {
    return sortedLetters(a.flat()) === sortedLetters(b.flat());
  }
  if (strict) return wanted.every((w) => have.has(w));
  const telling = wanted.filter((w) => !COMMON.has(w));
  return telling.length > 0
    ? telling.some((w) => have.has(w))
    : wanted.every((w) => have.has(w));
}
