import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { z } from "zod";
import type { AmendmentRecord } from "./amendment";
import { runPipeline, type AnalysisResult } from "./pipeline";
import { loadSampleCorpus, sampleCorpus } from "./sample-corpus";
import { clauseSchema, documentSchema, featureSchema, type Corpus, type Feature } from "./types";

export const defaultFeature: Feature = {
  description: "Cross-border payments ledger that lets the Testonia Audit Office pull transaction history, supports account deletion and sends breach alerts.",
  jurisdictions: ["Demoland", "Testonia"],
  dataTypes: ["financial_records", "personal_data"],
  actions: ["transfer_cross_border", "delete", "notify_individuals"],
  scenarioConditions: ["audit_request", "breach_detected"],
};

const storedSchema = z.object({
  corpus: z.object({ documents: z.array(documentSchema), clauses: z.array(clauseSchema) }),
  feature: featureSchema.nullable(),
  amendments: z.array(z.custom<AmendmentRecord>((v) => typeof v === "object" && v !== null && "diff" in v)),
});

interface Store {
  hydrated: boolean;
  corpus: Corpus;
  feature: Feature | null;
  analysis: AnalysisResult | null;
  amendments: AmendmentRecord[];
  sampleFeedback: { status: "success" | "error"; message: string } | null;
  storageError: string | null;
  setCorpus: (c: Corpus) => void;
  setFeature: (f: Feature) => void;
  addAmendment: (c: Corpus, r: AmendmentRecord) => void;
  resetSample: () => void;
  clearCorpus: () => void;
}

const Ctx = createContext<Store | null>(null);
const KEY = "lexforge:v1";

export function LexForgeProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [corpus, setCorpus] = useState<Corpus>(sampleCorpus);
  const [feature, setFeature] = useState<Feature | null>(defaultFeature);
  const [amendments, setAmendments] = useState<AmendmentRecord[]>([]);
  const [sampleFeedback, setSampleFeedback] = useState<Store["sampleFeedback"]>(null);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = storedSchema.safeParse(JSON.parse(raw));
        if (parsed.success) {
          setCorpus(parsed.data.corpus);
          setFeature(parsed.data.feature);
          setAmendments(parsed.data.amendments);
        }
      }
    } catch {
      /* ignore corrupt storage */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ corpus, feature, amendments }));
      setStorageError(null);
    } catch {
      setStorageError("Browser storage is unavailable or full. Your corpus is available while switching pages, but cannot be saved after a reload. Allow browser storage or free space to save it.");
    }
  }, [hydrated, corpus, feature, amendments]);

  const analysis = useMemo(
    () => (feature && corpus.clauses.length > 0 ? runPipeline(corpus, feature) : null),
    [corpus, feature],
  );

  const value: Store = {
    hydrated, corpus, feature, analysis, amendments, sampleFeedback, storageError,
    setCorpus, setFeature,
    addAmendment: (c, r) => { setCorpus(c); setAmendments((a) => [r, ...a]); },
    resetSample: () => {
      try {
        const nextCorpus = loadSampleCorpus();
        setCorpus(nextCorpus);
        setFeature(defaultFeature);
        setAmendments([]);
        setSampleFeedback({ status: "success", message: `Loaded FICTIONAL Demoland and Testonia: ${nextCorpus.documents.length} documents and ${nextCorpus.clauses.length} clauses. All sample clauses passed validation and exact-quote verification.` });
      } catch (error) {
        setSampleFeedback({ status: "error", message: `Sample data could not be loaded. ${error instanceof Error ? error.message : "Validation failed."} Your current corpus was not changed.` });
      }
    },
    clearCorpus: () => { setCorpus({ documents: [], clauses: [] }); setAmendments([]); setSampleFeedback(null); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLexForge(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useLexForge must be used inside LexForgeProvider");
  return s;
}
