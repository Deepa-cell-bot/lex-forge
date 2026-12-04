import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Clause, Conflict, Verification } from "@/lib/lexforge/types";
import { useLexForge } from "@/lib/lexforge/store";
import { StatusBadge } from "./StatusBadge";
import { FictionalLabel } from "./Notices";

function ClauseEvidence({ clause, check, role }: { clause: Clause; check: Verification; role: string }) {
  const { corpus } = useLexForge();
  const doc = corpus.documents.find((d) => d.id === clause.document);
  return (
    <section className="rounded-md border border-border bg-background p-4" aria-label={`${role} clause ${clause.id}`}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-mono text-sm font-semibold">{clause.id}</h3>
        <span className="text-xs uppercase tracking-wide text-muted-foreground">{role}</span>
        {clause.isFictional ? <FictionalLabel /> : null}
      </div>
      <dl className="mt-3 grid grid-cols-[8rem_minmax(0,1fr)] gap-y-1 text-sm">
        <dt className="text-muted-foreground">Document</dt><dd>{doc?.title ?? "Missing"}</dd>
        <dt className="text-muted-foreground">Jurisdiction</dt><dd>{clause.jurisdiction}</dd>
        <dt className="text-muted-foreground">Section</dt><dd>{clause.section}</dd>
        <dt className="text-muted-foreground">Page</dt><dd>{clause.page ?? "Not given"}</dd>
        <dt className="text-muted-foreground">Verification</dt>
        <dd><StatusBadge status={check.ok ? "Verified" : "Blocked"} /> <span className="ml-1 text-xs text-muted-foreground">{check.reason}</span></dd>
      </dl>
      <blockquote className="mt-3 border-l-2 border-primary pl-3 font-mono text-sm leading-relaxed">“{clause.verbatimText}”</blockquote>
    </section>
  );
}

export function EvidencePanel({ conflict, onClose }: { conflict: Conflict | null; onClose: () => void }) {
  return (
    <Sheet open={conflict !== null} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {conflict ? (
          <>
            <SheetHeader>
              <SheetTitle>Evidence: {conflict.requiring.id} vs {conflict.prohibiting.id}</SheetTitle>
              <SheetDescription>{conflict.nature}</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 px-4 pb-6">
              <StatusBadge status={conflict.status} />
              <div>
                <h3 className="text-sm font-semibold">Conclusion supported</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {conflict.status === "Insufficient evidence"
                    ? "No conclusion — at least one quote failed verification and the finding is blocked."
                    : conflict.whyIncompatible}
                </p>
              </div>
              <ClauseEvidence clause={conflict.requiring} check={conflict.requiringCheck} role="Requires" />
              <ClauseEvidence clause={conflict.prohibiting} check={conflict.prohibitingCheck} role="Prohibits" />
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
