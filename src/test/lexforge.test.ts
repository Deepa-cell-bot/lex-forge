import { describe, expect, it } from "vitest";
import { diffConflicts, simulate } from "@/lib/lexforge/amendment";
import { proposeArchitecture } from "@/lib/lexforge/architecture";
import { detectConflicts } from "@/lib/lexforge/conflicts";
import { runPipeline } from "@/lib/lexforge/pipeline";
import { guardRights } from "@/lib/lexforge/rights";
import { demoScenario, sampleCorpus } from "@/lib/lexforge/sample-corpus";
import { defaultFeature } from "@/lib/lexforge/store";
import type { Corpus } from "@/lib/lexforge/types";
import { verifyClause } from "@/lib/lexforge/verifier";

const tamper = (id: string, text: string): Corpus => ({
  ...sampleCorpus,
  clauses: sampleCorpus.clauses.map((c) => (c.id === id ? { ...c, verbatimText: text } : c)),
});

describe("fictional demo", () => {
  it("loads only the fictional countries Demoland and Testonia", () => {
    expect(sampleCorpus.documents.map((d) => d.jurisdiction)).toEqual(["Demoland", "Testonia"]);
    expect(sampleCorpus.documents.every((d) => d.isFictional)).toBe(true);
    expect(sampleCorpus.clauses.every((c) => c.isFictional)).toBe(true);
  });
  it("includes the local storage requirement and conflicting auditor access", () => {
    const result = runPipeline(sampleCorpus, demoScenario);
    expect(result.evidence.find((c) => c.id === "DEM-4.1")?.action).toBe("store_locally");
    expect(result.conflicts.find((c) => c.requiring.id === "TES-7" && c.prohibiting.id === "DEM-4.2")?.status).toBe("Conflict under stated scenario");
  });
  it("activates the erasure and retention conflict", () => {
    expect(runPipeline(sampleCorpus, demoScenario).conflicts.find((c) => c.requiring.id === "DEM-9.3" && c.prohibiting.id === "TES-11")?.status).toBe("Conflict under stated scenario");
  });
  it("activates the breach notification and investigation hold conflict", () => {
    expect(runPipeline(sampleCorpus, demoScenario).conflicts.find((c) => c.requiring.id === "DEM-12.1" && c.prohibiting.id === "TES-15.2")?.status).toBe("Conflict under stated scenario");
  });
});

describe("verifier", () => {
  it("accepts every sample quote as an exact substring", () => {
    for (const c of sampleCorpus.clauses) expect(verifyClause(sampleCorpus, c.id).ok).toBe(true);
  });
  it("blocks an unknown clause id", () => {
    expect(verifyClause(sampleCorpus, "NOPE-1").ok).toBe(false);
  });
  it("blocks a quote that was paraphrased", () => {
    expect(verifyClause(tamper("DEM-4.2", "A controller must not move financial records abroad."), "DEM-4.2").ok).toBe(false);
  });
});

describe("conflict rules", () => {
  const byPair = (corpus: Corpus, scenario: string[], r: string, p: string) =>
    detectConflicts(corpus, corpus.clauses, scenario).find((c) => c.requiring.id === r && c.prohibiting.id === p);

  it("flags requires vs prohibits on the same action and data type as a conflict when conditions hold", () => {
    expect(byPair(sampleCorpus, ["audit_request"], "TES-7", "DEM-4.2")?.status).toBe("Conflict under stated scenario");
  });
  it("marks it Potential when a condition is not stated", () => {
    expect(byPair(sampleCorpus, [], "TES-7", "DEM-4.2")?.status).toBe("Potential");
  });
  it("marks it Insufficient evidence when a quote fails verification", () => {
    expect(byPair(tamper("TES-7", "made up"), ["audit_request"], "TES-7", "DEM-4.2")?.status).toBe("Insufficient evidence");
  });
  it("never pairs clauses with different actions", () => {
    const all = detectConflicts(sampleCorpus, sampleCorpus.clauses, []);
    for (const c of all) expect(c.requiring.action).toBe(c.prohibiting.action);
  });
});

describe("rights guard", () => {
  it("inserts mandatory rights verbatim", () => {
    const rights = guardRights(sampleCorpus, sampleCorpus.clauses);
    const erasure = rights.find((r) => r.clause.id === "DEM-9.3");
    expect(erasure?.specText).toBe(sampleCorpus.clauses.find((c) => c.id === "DEM-9.3")?.verbatimText);
    expect(erasure?.status).toBe("Verified evidence");
  });
  it("marks a right without evidence Unverified, never Compliant", () => {
    const corpus = tamper("DEM-12.1", "Breaches should probably be reported eventually.");
    const r = guardRights(corpus, corpus.clauses).find((x) => x.clause.id === "DEM-12.1");
    expect(r?.status).toBe("Unverified");
  });
  it("offers no workaround for a conflict that touches a mandatory right", () => {
    const c = detectConflicts(sampleCorpus, sampleCorpus.clauses, []).find((x) => x.requiring.id === "DEM-9.3");
    expect(c && proposeArchitecture(c).safe).toBe(false);
  });
});

describe("amendment diff", () => {
  it("resolves the audit conflict when Demoland's export ban becomes a requirement", () => {
    const { record, corpus } = simulate(sampleCorpus, defaultFeature,
      { clauseId: "DEM-4.2", newText: "A controller shall transfer financial records to authorised foreign auditors on request.", newEffect: "requires", newConditions: [] },
      "a1", "2026-01-01T00:00:00Z");
    expect(record.diff.resolved.map((c) => c.requiring.id)).toContain("TES-7");
    expect(verifyClause(corpus, "DEM-4.2").ok).toBe(true);
    expect(corpus.clauses.find((c) => c.id === "DEM-4.2")?.section).toContain("SIMULATED");
  });
  it("reports unchanged and new conflicts", () => {
    const before = runPipeline(sampleCorpus, defaultFeature).conflicts;
    const diff = diffConflicts(before, before);
    expect(diff.unchanged).toHaveLength(before.length);
    expect(diffConflicts([], before).added).toHaveLength(before.length);
  });
});
