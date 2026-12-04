import { runPipeline } from "./pipeline";
import type { Clause, Conflict, Corpus, Effect, Feature } from "./types";

export interface AmendmentInput {
  clauseId: string;
  newText: string;
  newEffect: Effect;
  newConditions: string[];
}

export interface ConflictDiff {
  added: Conflict[];
  resolved: Conflict[];
  unchanged: Conflict[];
  statusChanged: { before: Conflict; after: Conflict }[];
}

export interface AmendmentRecord {
  id: string;
  at: string;
  clauseId: string;
  beforeText: string;
  afterText: string;
  beforeEffect: Effect;
  afterEffect: Effect;
  diff: ConflictDiff;
  affectedComponents: string[];
}

/** Returns a corpus copy where the clause and its passage in the source document are replaced, labelled SIMULATED. */
export function applyAmendment(corpus: Corpus, a: AmendmentInput): Corpus {
  const target = corpus.clauses.find((c) => c.id === a.clauseId);
  if (!target) throw new Error(`Clause ${a.clauseId} not found`);
  const documents = corpus.documents.map((d) =>
    d.id === target.document ? { ...d, text: d.text.replace(target.verbatimText, a.newText) } : d,
  );
  const clauses: Clause[] = corpus.clauses.map((c) =>
    c.id === a.clauseId
      ? { ...c, verbatimText: a.newText, effect: a.newEffect, conditions: a.newConditions, section: c.section.includes("SIMULATED") ? c.section : `${c.section} [SIMULATED]` }
      : c,
  );
  return { documents, clauses };
}

const pairKey = (c: Conflict) => `${c.requiring.id}|${c.prohibiting.id}|${c.action}|${c.dataType}`;

export function diffConflicts(before: Conflict[], after: Conflict[]): ConflictDiff {
  const b = new Map(before.map((c) => [pairKey(c), c]));
  const a = new Map(after.map((c) => [pairKey(c), c]));
  const diff: ConflictDiff = { added: [], resolved: [], unchanged: [], statusChanged: [] };
  for (const [k, c] of a) {
    const prev = b.get(k);
    if (!prev) diff.added.push(c);
    else if (prev.status !== c.status) diff.statusChanged.push({ before: prev, after: c });
    else diff.unchanged.push(c);
  }
  for (const [k, c] of b) if (!a.has(k)) diff.resolved.push(c);
  return diff;
}

export function simulate(corpus: Corpus, feature: Feature, input: AmendmentInput, id: string, at: string) {
  const target = corpus.clauses.find((c) => c.id === input.clauseId);
  if (!target) throw new Error(`Clause ${input.clauseId} not found`);
  const amended = applyAmendment(corpus, input);
  const before = runPipeline(corpus, feature);
  const after = runPipeline(amended, feature);
  const diff = diffConflicts(before.conflicts, after.conflicts);
  const touched = [...diff.added, ...diff.resolved, ...diff.statusChanged.map((s) => s.after)].map((c) => c.key);
  const affectedComponents = [
    ...new Set([...before.proposals, ...after.proposals].filter((p) => touched.includes(p.conflictKey)).flatMap((p) => p.components)),
  ];
  const record: AmendmentRecord = {
    id, at, clauseId: input.clauseId,
    beforeText: target.verbatimText, afterText: input.newText,
    beforeEffect: target.effect, afterEffect: input.newEffect,
    diff, affectedComponents,
  };
  return { corpus: amended, record };
}
