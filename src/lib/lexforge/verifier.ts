import type { Clause, Corpus, Verification } from "./types";

/** A quote is valid only if the clause id exists and its text is an exact substring of its source document. */
export function verifyClause(corpus: Corpus, clauseId: string): Verification {
  const clause = corpus.clauses.find((c) => c.id === clauseId);
  if (!clause) return { ok: false, reason: `Clause id "${clauseId}" does not exist in the corpus.` };
  const doc = corpus.documents.find((d) => d.id === clause.document);
  if (!doc) return { ok: false, reason: `Source document "${clause.document}" is not in the corpus.` };
  if (clause.verbatimText.trim().length === 0) return { ok: false, reason: "Quote is empty." };
  if (!doc.text.includes(clause.verbatimText))
    return { ok: false, reason: "Quote is not an exact substring of its source document." };
  return { ok: true, reason: `Exact match found in "${doc.title}".` };
}

export function verifiedClauses(corpus: Corpus): Clause[] {
  return corpus.clauses.filter((c) => verifyClause(corpus, c.id).ok);
}
