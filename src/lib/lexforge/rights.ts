import type { Clause, Corpus } from "./types";
import { verifyClause } from "./verifier";

export type RightStatus = "Verified evidence" | "Unverified";

export interface RightEntry {
  clause: Clause;
  status: RightStatus;
  reason: string;
  /** Inserted exactly as written in the source; never paraphrased. */
  specText: string;
}

export function guardRights(corpus: Corpus, clauses: Clause[]): RightEntry[] {
  return clauses
    .filter((c) => c.mandatoryRight)
    .map((clause) => {
      const v = verifyClause(corpus, clause.id);
      return {
        clause,
        status: v.ok ? "Verified evidence" : "Unverified",
        reason: v.reason,
        specText: clause.verbatimText,
      };
    });
}
