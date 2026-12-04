import { z } from "zod";

export const MAX_UPLOAD_BYTES = 200 * 1024;

export const effectSchema = z.enum(["requires", "prohibits"]);
export type Effect = z.infer<typeof effectSchema>;

const token = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9_]+$/, "Use lowercase letters, digits and underscores");

export const documentSchema = z.object({
  id: z.string().min(1).max(80),
  jurisdiction: z.string().trim().min(1).max(80),
  title: z.string().trim().min(1).max(200),
  text: z.string().min(1).max(MAX_UPLOAD_BYTES),
  isFictional: z.boolean(),
});
export type LegalDocument = z.infer<typeof documentSchema>;

export const clauseSchema = z.object({
  id: z.string().min(1).max(80),
  jurisdiction: z.string().trim().min(1).max(80),
  document: z.string().min(1),
  section: z.string().trim().min(1).max(80),
  page: z.number().int().positive().optional(),
  verbatimText: z.string().min(1).max(5000),
  topic: token,
  effect: effectSchema,
  action: token,
  dataType: token,
  conditions: z.array(token).max(10),
  mandatoryRight: z.boolean(),
  isFictional: z.boolean(),
});
export type Clause = z.infer<typeof clauseSchema>;

export interface Corpus {
  documents: LegalDocument[];
  clauses: Clause[];
}

export const featureSchema = z.object({
  description: z.string().trim().min(10, "Describe the feature in at least 10 characters").max(2000),
  jurisdictions: z.array(z.string()).min(2, "Pick at least two jurisdictions"),
  dataTypes: z.array(token).min(1, "Pick at least one data type"),
  actions: z.array(token).min(1, "Pick at least one action"),
  scenarioConditions: z.array(token),
});
export type Feature = z.infer<typeof featureSchema>;

export type ConflictStatus =
  | "Conflict under stated scenario"
  | "Potential"
  | "Insufficient evidence";

export interface Verification {
  ok: boolean;
  reason: string;
}

export interface Conflict {
  key: string;
  action: string;
  dataType: string;
  requiring: Clause;
  prohibiting: Clause;
  status: ConflictStatus;
  nature: string;
  whyIncompatible: string;
  requiringCheck: Verification;
  prohibitingCheck: Verification;
  unmetConditions: string[];
}
