// An explicit { behavior: "smooth" } overrides the reduced-motion rule in
// index.css, so scroll calls ask this instead of hard-coding "smooth".
export function scrollBehavior() {
  const reduce =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  return reduce ? "auto" : "smooth";
}

// Runs a change that can add content above what the reader is looking at, and
// scrolls by the same amount so it stays put. Browsers with scroll anchoring do
// this themselves; Safari has gone without it.
export function keepPlace(container, change) {
  if (!container || window.CSS?.supports?.("overflow-anchor: auto")) {
    change();
    return;
  }
  // 1px of slack: a heading scrolled to the very top can sit at -0.4.
  const headings = [...container.querySelectorAll("h2, h3")];
  const anchor =
    headings.find((h) => h.getBoundingClientRect().top >= -1) ||
    headings.at(-1);
  const before = anchor?.getBoundingClientRect().top;
  change();
  if (!anchor?.isConnected) return;
  const moved = anchor.getBoundingClientRect().top - before;
  if (moved) window.scrollBy({ top: moved, behavior: "instant" });
}
