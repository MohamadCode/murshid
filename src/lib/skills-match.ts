// Comparing skill names that come from different places (a student's profile, course data,
// or skills the AI pulled out of a job posting). Exact string equality misses obvious matches
// such as "Communication" vs "Stakeholder Communication", so we compare whole words instead.

function words(name: string): Set<string> {
  return new Set(
    name
      .toLowerCase()
      .replace(/[^a-z0-9+#.\u0600-\u06ff]+/g, " ")
      .split(" ")
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter(Boolean)
  );
}

/**
 * True when two names describe the same skill: every word of the shorter name appears in the
 * longer one ("Communication" ~ "Stakeholder Communication", "Power BI" ~ "power bi").
 * Whole words only, so "Java" does not match "JavaScript".
 */
export function sameSkill(a: string, b: string): boolean {
  const wa = words(a);
  const wb = words(b);
  if (!wa.size || !wb.size) return false;
  const [small, big] = wa.size <= wb.size ? [wa, wb] : [wb, wa];
  for (const w of small) if (!big.has(w)) return false;
  return true;
}

/** The entry in `list` that matches `name`, if any. */
export function findSkill(name: string, list: string[]): string | undefined {
  return list.find((x) => sameSkill(name, x));
}
