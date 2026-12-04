import type { Clause, Conflict, ConflictStatus, Corpus, Verification } from "./types";
import { verifyClause } from "./verifier";

export function conflictKey(a: Clause, b: Clause): string {
  return `${a.action}|${a.dataType}|${a.id}|${b.id}`;
}

export function classify(
  requiringCheck: Verification,
  prohibitingCheck: Verification,
  unmet: string[],
): ConflictStatus {
  if (!requiringCheck.ok || !prohibitingCheck.ok) return "Insufficient evidence";
  return unmet.length === 0 ? "Conflict under stated scenario" : "Potential";
}

/** Same action and data type, one requires and one prohibits. */
export function detectConflicts(corpus: Corpus, clauses: Clause[], scenario: string[]): Conflict[] {
  const out: Conflict[] = [];
  for (const r of clauses) {
    if (r.effect !== "requires") continue;
    for (const p of clauses) {
      if (p.effect !== "prohibits") continue;
      if (r.action !== p.action || r.dataType !== p.dataType) continue;
      const requiringCheck = verifyClause(corpus, r.id);
      const prohibitingCheck = verifyClause(corpus, p.id);
      const unmet = [...new Set([...r.conditions, ...p.conditions])].filter((c) => !scenario.includes(c));
      const status = classify(requiringCheck, prohibitingCheck, unmet);
      out.push({
        key: conflictKey(r, p),
        action: r.action,
        dataType: r.dataType,
        requiring: r,
        prohibiting: p,
        status,
        unmetConditions: unmet,
        requiringCheck,
        prohibitingCheck,
        nature: `${r.jurisdiction} requires "${r.action}" on ${r.dataType}; ${p.jurisdiction} prohibits it.`,
        whyIncompatible:
          unmet.length === 0
            ? `In the stated scenario both clauses apply at once: performing "${r.action}" breaches ${p.jurisdiction} ${p.section}, not performing it breaches ${r.jurisdiction} ${r.section}.`
            : `Both clauses would apply only if these conditions also hold: ${unmet.join(", ")}. Whether they do is unclear from the stated scenario.`,
      });
    }
  }
  return out;
}
