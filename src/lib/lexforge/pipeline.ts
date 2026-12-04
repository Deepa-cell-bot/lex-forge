import { proposeArchitecture, type ArchitectureProposal } from "./architecture";
import { detectConflicts } from "./conflicts";
import { guardRights, type RightEntry } from "./rights";
import type { Clause, Conflict, Corpus, Feature } from "./types";
import { verifyClause } from "./verifier";

export interface StageResult {
  name: string;
  summary: string;
  findings: string[];
}

export interface AnalysisResult {
  stages: StageResult[];
  inScope: Clause[];
  evidence: Clause[];
  blocked: { clause: Clause; reason: string }[];
  conflicts: Conflict[];
  proposals: ArchitectureProposal[];
  rights: RightEntry[];
}

export function vocabulary(corpus: Corpus) {
  const uniq = (xs: string[]) => [...new Set(xs)].sort();
  return {
    jurisdictions: uniq(corpus.clauses.map((c) => c.jurisdiction)),
    dataTypes: uniq(corpus.clauses.map((c) => c.dataType)),
    actions: uniq(corpus.clauses.map((c) => c.action)),
    conditions: uniq(corpus.clauses.flatMap((c) => c.conditions)),
  };
}

export function runPipeline(corpus: Corpus, feature: Feature): AnalysisResult {
  // 1. Feature Analysis
  const words = feature.description.toLowerCase();
  const vocab = vocabulary(corpus);
  const hinted = [...vocab.actions, ...vocab.dataTypes].filter((t) => words.includes(t.replace(/_/g, " ")));
  const s1: StageResult = {
    name: "Feature Analysis",
    summary: `${feature.actions.length} action(s), ${feature.dataTypes.length} data type(s), ${feature.scenarioConditions.length} scenario condition(s).`,
    findings: [
      `Actions: ${feature.actions.join(", ")}`,
      `Data types: ${feature.dataTypes.join(", ")}`,
      `Scenario conditions: ${feature.scenarioConditions.join(", ") || "none stated"}`,
      ...(hinted.length ? [`Description mentions: ${hinted.join(", ")}`] : []),
    ],
  };

  // 2. Jurisdiction Mapping
  const inScope = corpus.clauses.filter((c) => feature.jurisdictions.includes(c.jurisdiction));
  const s2: StageResult = {
    name: "Jurisdiction Mapping",
    summary: `${inScope.length} clause(s) across ${feature.jurisdictions.length} jurisdiction(s).`,
    findings: feature.jurisdictions.map((j) => `${j}: ${inScope.filter((c) => c.jurisdiction === j).length} clause(s)`),
  };

  // 3. Evidence Retrieval
  const relevant = inScope.filter((c) => feature.actions.includes(c.action) && feature.dataTypes.includes(c.dataType));
  const evidence: Clause[] = [];
  const blocked: AnalysisResult["blocked"] = [];
  for (const c of relevant) {
    const v = verifyClause(corpus, c.id);
    if (v.ok) evidence.push(c);
    else blocked.push({ clause: c, reason: v.reason });
  }
  const s3: StageResult = {
    name: "Evidence Retrieval",
    summary: `${evidence.length} verified quote(s), ${blocked.length} blocked.`,
    findings: [
      ...evidence.map((c) => `${c.id} (${c.jurisdiction} ${c.section}) — verified`),
      ...blocked.map((b) => `${b.clause.id} — BLOCKED: ${b.reason}`),
    ],
  };

  // 4. Conflict Detection
  const conflicts = detectConflicts(corpus, relevant, feature.scenarioConditions);
  const s4: StageResult = {
    name: "Conflict Detection",
    summary: `${conflicts.length} conflict(s) found.`,
    findings: conflicts.map((c) => `${c.requiring.id} vs ${c.prohibiting.id}: ${c.status}`),
  };

  // 5. Architecture
  const proposals = conflicts.map(proposeArchitecture);
  const s5: StageResult = {
    name: "Architecture",
    summary: `${proposals.filter((p) => p.safe).length} draft workaround(s), ${proposals.filter((p) => !p.safe).length} without a safe workaround.`,
    findings: proposals.map((p) => `${p.conflictKey.split("|").slice(2).join(" vs ")}: ${p.title}`),
  };

  // 6. Rights Protection
  const rights = guardRights(corpus, inScope);
  const s6: StageResult = {
    name: "Rights Protection",
    summary: `${rights.length} mandatory right(s) inserted verbatim into the spec.`,
    findings: rights.map((r) => `${r.clause.id}: ${r.status}`),
  };

  return { stages: [s1, s2, s3, s4, s5, s6], inScope, evidence, blocked, conflicts, proposals, rights };
}
