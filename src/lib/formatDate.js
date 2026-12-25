/** "Today", or a short date like "Dec 5", for the saved and history lists. */
export function formatDate(ts) {
  const d = new Date(ts);
  const today = new Date();
  if (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  ) {
    return "Today";
  }
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric" });
}
