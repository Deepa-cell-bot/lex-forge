import type { Clause, Corpus, Feature, LegalDocument } from "./types";
import { clauseSchema, documentSchema } from "./types";
import { verifyClause } from "./verifier";

/* FICTIONAL DEMONSTRATION DATA — Demoland and Testonia do not exist. No real law is quoted. */

const demolandText = `DEMOLAND DATA STEWARDSHIP ACT (FICTIONAL)

Section 4.1 — Localisation. Personal data and financial records of Demoland residents shall be stored only on infrastructure physically located within Demoland.

Section 4.2 — Export restriction. A controller shall not transfer financial records of Demoland residents to any recipient outside Demoland.

Section 9.3 — Right to erasure. Upon a verified erasure request, the controller shall delete the personal data of the requesting individual within 30 days.

Section 12.1 — Breach notice to individuals. Where a personal data breach is detected, the controller shall notify every affected individual within 72 hours of detection.`;

const testoniaText = `TESTONIA FINANCIAL OVERSIGHT CODE (FICTIONAL)

Article 7 — Audit access. On receipt of an audit request from the Testonia Audit Office, an operator shall transfer the requested financial records to the Testonia Audit Office within 10 business days, wherever those records are held.

Article 11 — Retention. During the mandatory retention period, an operator shall not delete customer personal data used for identity verification.

Article 15(2) — Investigation hold. Where a breach is detected and a law enforcement hold has been issued, the operator shall not notify affected individuals until the hold is lifted.

Article 15(1) — Breach notice to regulator. Where a breach is detected, the operator shall notify the Testonia Audit Office within 24 hours of detection.`;

export const sampleDocuments: LegalDocument[] = [
  { id: "doc-demoland-dsa", jurisdiction: "Demoland", title: "Demoland Data Stewardship Act (fictional)", text: demolandText, isFictional: true },
  { id: "doc-testonia-foc", jurisdiction: "Testonia", title: "Testonia Financial Oversight Code (fictional)", text: testoniaText, isFictional: true },
];

const base = { isFictional: true } as const;

export const sampleClauses: Clause[] = [
  { ...base, id: "DEM-4.1", jurisdiction: "Demoland", document: "doc-demoland-dsa", section: "Section 4.1", page: 2, topic: "data_localization", effect: "requires", action: "store_locally", dataType: "financial_records", conditions: [], mandatoryRight: false,
    verbatimText: "Personal data and financial records of Demoland residents shall be stored only on infrastructure physically located within Demoland." },
  { ...base, id: "DEM-4.2", jurisdiction: "Demoland", document: "doc-demoland-dsa", section: "Section 4.2", page: 2, topic: "data_localization", effect: "prohibits", action: "transfer_cross_border", dataType: "financial_records", conditions: [], mandatoryRight: false,
    verbatimText: "A controller shall not transfer financial records of Demoland residents to any recipient outside Demoland." },
  { ...base, id: "DEM-9.3", jurisdiction: "Demoland", document: "doc-demoland-dsa", section: "Section 9.3", page: 5, topic: "erasure", effect: "requires", action: "delete", dataType: "personal_data", conditions: ["erasure_request"], mandatoryRight: true,
    verbatimText: "Upon a verified erasure request, the controller shall delete the personal data of the requesting individual within 30 days." },
  { ...base, id: "DEM-12.1", jurisdiction: "Demoland", document: "doc-demoland-dsa", section: "Section 12.1", page: 7, topic: "breach_notification", effect: "requires", action: "notify_individuals", dataType: "personal_data", conditions: ["breach_detected"], mandatoryRight: true,
    verbatimText: "Where a personal data breach is detected, the controller shall notify every affected individual within 72 hours of detection." },
  { ...base, id: "TES-7", jurisdiction: "Testonia", document: "doc-testonia-foc", section: "Article 7", page: 3, topic: "audit_access", effect: "requires", action: "transfer_cross_border", dataType: "financial_records", conditions: ["audit_request"], mandatoryRight: false,
    verbatimText: "On receipt of an audit request from the Testonia Audit Office, an operator shall transfer the requested financial records to the Testonia Audit Office within 10 business days, wherever those records are held." },
  { ...base, id: "TES-11", jurisdiction: "Testonia", document: "doc-testonia-foc", section: "Article 11", page: 4, topic: "retention", effect: "prohibits", action: "delete", dataType: "personal_data", conditions: ["retention_period_active"], mandatoryRight: false,
    verbatimText: "During the mandatory retention period, an operator shall not delete customer personal data used for identity verification." },
  { ...base, id: "TES-15.2", jurisdiction: "Testonia", document: "doc-testonia-foc", section: "Article 15(2)", page: 6, topic: "breach_notification", effect: "prohibits", action: "notify_individuals", dataType: "personal_data", conditions: ["breach_detected", "law_enforcement_hold"], mandatoryRight: false,
    verbatimText: "Where a breach is detected and a law enforcement hold has been issued, the operator shall not notify affected individuals until the hold is lifted." },
  { ...base, id: "TES-15.1", jurisdiction: "Testonia", document: "doc-testonia-foc", section: "Article 15(1)", page: 6, topic: "breach_notification", effect: "requires", action: "notify_regulator", dataType: "personal_data", conditions: ["breach_detected"], mandatoryRight: true,
    verbatimText: "Where a breach is detected, the operator shall notify the Testonia Audit Office within 24 hours of detection." },
];

export const sampleCorpus: Corpus = { documents: sampleDocuments, clauses: sampleClauses };

/** Validate a fresh copy before publishing it to the shared workspace. */
export function loadSampleCorpus(source: Corpus = sampleCorpus): Corpus {
  const corpus: Corpus = {
    documents: source.documents.map((document) => {
      const result = documentSchema.safeParse(document);
      if (!result.success) throw new Error(`Document ${document.id}: ${result.error.issues.map((issue) => issue.message).join("; ")}`);
      return result.data;
    }),
    clauses: source.clauses.map((clause) => {
      const result = clauseSchema.safeParse(clause);
      if (!result.success) throw new Error(`Clause ${clause.id}: ${result.error.issues.map((issue) => issue.message).join("; ")}`);
      return result.data;
    }),
  };
  for (const clause of corpus.clauses) {
    const check = verifyClause(corpus, clause.id);
    if (!check.ok) throw new Error(`Clause ${clause.id}: ${check.reason}`);
  }
  return corpus;
}

export const demoScenario: Feature = {
  description: "FICTIONAL DEMONSTRATION: A payments service stores Demoland user records locally while granting the Testonia Audit Office cross-border access. An erasure request occurs during retention, and a breach occurs during a law enforcement hold.",
  jurisdictions: ["Demoland", "Testonia"],
  dataTypes: ["financial_records", "personal_data"],
  actions: ["store_locally", "transfer_cross_border", "delete", "notify_individuals", "notify_regulator"],
  scenarioConditions: ["audit_request", "erasure_request", "retention_period_active", "breach_detected", "law_enforcement_hold"],
};
