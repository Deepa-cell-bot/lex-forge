import type { Conflict } from "./types";

export interface ArchitectureProposal {
  conflictKey: string;
  safe: boolean;
  title: string;
  reasonIfUnsafe?: string;
  dataFlow: string[];
  storage: string[];
  accessControl: string[];
  audit: string[];
  encryption: string[];
  policyChanges: string[];
  risks: string[];
  components: string[];
}

interface Template {
  topics: string[];
  build: (c: Conflict) => Omit<ArchitectureProposal, "conflictKey" | "safe">;
}

const templates: Template[] = [
  {
    topics: ["data_localization", "audit_access"],
    build: (c) => ({
      title: "In-jurisdiction audit enclave",
      dataFlow: [
        `${c.requiring.jurisdiction} auditor`,
        "Supervised remote viewing session",
        `Audit enclave inside ${c.prohibiting.jurisdiction}`,
        `Primary store inside ${c.prohibiting.jurisdiction}`,
      ],
      storage: [`All ${c.dataType} remain on infrastructure inside ${c.prohibiting.jurisdiction}.`, "Audit enclave holds a read-only, request-scoped view; no export path."],
      accessControl: ["Time-boxed auditor accounts issued per audit request.", "Copy, download and print disabled in the viewing session.", "Two-person approval to open a session."],
      audit: ["Every query and screen in the session is logged immutably.", "Log retained inside the storing jurisdiction."],
      encryption: ["Data at rest encrypted with keys held only in the storing jurisdiction.", "Session traffic encrypted end to end."],
      policyChanges: ["Add an audit-request intake procedure that routes requests to the enclave.", "Document why remote viewing is treated as not being a transfer — needs legal review."],
      risks: ["The auditor may insist on physical transfer of records.", "Remote viewing may itself be construed as a transfer."],
      components: ["Primary data store", "Audit enclave", "Access gateway", "Audit log"],
    }),
  },
];

/** Topics where any workaround would delay or block a mandatory right. */
const rightBlockingTopics = new Set(["erasure", "retention", "breach_notification"]);

export function proposeArchitecture(c: Conflict): ArchitectureProposal {
  const empty = { dataFlow: [], storage: [], accessControl: [], audit: [], encryption: [], policyChanges: [], risks: [], components: [] };
  if (c.status === "Insufficient evidence") {
    return { conflictKey: c.key, safe: false, title: "No proposal", reasonIfUnsafe: "Evidence failed verification, so no architecture is drafted.", ...empty };
  }
  const topics = [c.requiring.topic, c.prohibiting.topic];
  const touchesRight = c.requiring.mandatoryRight || topics.some((t) => rightBlockingTopics.has(t));
  if (touchesRight) {
    return {
      conflictKey: c.key,
      safe: false,
      title: "No safe workaround found",
      reasonIfUnsafe: `Any workaround would delay or block a mandatory right (${c.requiring.jurisdiction} ${c.requiring.section}). LexForge never weakens mandatory rights; this conflict needs a decision by legal counsel.`,
      ...empty,
      components: ["Rights workflow"],
    };
  }
  const t = templates.find((tp) => topics.every((topic) => tp.topics.includes(topic)));
  if (!t) {
    return { conflictKey: c.key, safe: false, title: "No safe workaround found", reasonIfUnsafe: "No vetted template covers this combination of topics.", ...empty };
  }
  return { conflictKey: c.key, safe: true, ...t.build(c) };
}
