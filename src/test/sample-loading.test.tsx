import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SampleLoadFeedback } from "@/components/lexforge/SampleLoadFeedback";
import { loadSampleCorpus, sampleCorpus } from "@/lib/lexforge/sample-corpus";
import * as sampleData from "@/lib/lexforge/sample-corpus";
import { LexForgeProvider, useLexForge } from "@/lib/lexforge/store";
import { clauseSchema, documentSchema } from "@/lib/lexforge/types";
import { verifyClause } from "@/lib/lexforge/verifier";

function Consumer({ page }: { page: string }) {
  const { corpus, resetSample, hydrated } = useLexForge();
  return <>
    <button disabled={!hydrated} onClick={resetSample}>Load sample data</button>
    <SampleLoadFeedback />
    <div aria-label={page}>{JSON.stringify(corpus)}</div>
  </>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });

describe("sample loading", () => {
  it("loads validated fictional Demoland and Testonia clauses with exact source quotes", () => {
    const corpus = loadSampleCorpus();
    expect(corpus).not.toBe(sampleCorpus);
    expect(corpus.documents).toHaveLength(2);
    expect(corpus.clauses).toHaveLength(8);
    expect([...new Set(corpus.clauses.map((c) => c.jurisdiction))]).toEqual(["Demoland", "Testonia"]);
    for (const document of corpus.documents) {
      expect(documentSchema.safeParse(document).success).toBe(true);
      expect(document.isFictional).toBe(true);
    }
    for (const clause of corpus.clauses) {
      expect(clauseSchema.safeParse(clause).success).toBe(true);
      expect(clause.isFictional).toBe(true);
      expect(verifyClause(corpus, clause.id).ok).toBe(true);
    }
  });

  it("rejects invalid sample fields", () => {
    expect(() => loadSampleCorpus({ ...sampleCorpus, clauses: sampleCorpus.clauses.map((c) => ({ ...c, page: 0 })) })).toThrow("Clause DEM-4.1");
  });

  it("rejects a sample quote that is not an exact substring", () => {
    expect(() => loadSampleCorpus({ ...sampleCorpus, clauses: sampleCorpus.clauses.map((c) => ({ ...c, verbatimText: "Paraphrased quote" })) })).toThrow("not an exact substring");
  });

  it("replaces an empty saved corpus and shares the loaded state across page changes", async () => {
    localStorage.setItem("lexforge:v1", JSON.stringify({ corpus: { documents: [], clauses: [] }, feature: null, amendments: [] }));
    const view = render(<LexForgeProvider><Consumer page="Corpus" /></LexForgeProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeEnabled());
    expect(screen.getByLabelText("Corpus")).toHaveTextContent('"clauses":[]');
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByLabelText("Corpus")).toHaveTextContent('"id":"DEM-4.1"');
    expect(screen.getByLabelText("Corpus")).toHaveTextContent('"id":"TES-7"');
    expect(screen.getByRole("status")).toHaveTextContent("2 documents and 8 clauses");
    view.rerender(<LexForgeProvider><Consumer page="Command Center" /></LexForgeProvider>);
    expect(screen.getByLabelText("Command Center")).toHaveTextContent('"id":"TES-7"');
    const saved = localStorage.getItem("lexforge:v1");
    expect(saved).toContain('"id":"DEM-4.1"');
    expect(saved).toContain('"id":"TES-7"');
  });

  it("keeps loaded data available when browser storage fails and shows the reason", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Storage blocked", "SecurityError"); });
    render(<LexForgeProvider><Consumer page="Corpus" /></LexForgeProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeEnabled());
    await act(async () => { fireEvent.click(screen.getByRole("button")); });
    expect(screen.getByLabelText("Corpus")).toHaveTextContent('"id":"TES-7"');
    expect(screen.getByRole("alert")).toHaveTextContent("Browser storage is unavailable or full");
    expect(screen.getByRole("status")).toHaveTextContent("Loaded FICTIONAL Demoland and Testonia");
  });

  it("preserves the existing corpus and shows a validation failure", async () => {
    localStorage.setItem("lexforge:v1", JSON.stringify({ corpus: { documents: [], clauses: [] }, feature: null, amendments: [] }));
    vi.spyOn(sampleData, "loadSampleCorpus").mockImplementation(() => { throw new Error("Clause TES-7: Quote is not an exact substring of its source document."); });
    render(<LexForgeProvider><Consumer page="Corpus" /></LexForgeProvider>);
    await waitFor(() => expect(screen.getByRole("button")).toBeEnabled());
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByLabelText("Corpus")).toHaveTextContent('"clauses":[]');
    expect(screen.getByRole("alert")).toHaveTextContent("Clause TES-7: Quote is not an exact substring");
  });
});