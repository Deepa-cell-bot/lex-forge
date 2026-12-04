import { createFileRoute } from "@tanstack/react-router";
import { NoAnalysis, NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { StatusBadge } from "@/components/lexforge/StatusBadge";
import { useLexForge } from "@/lib/lexforge/store";
import type { ArchitectureProposal } from "@/lib/lexforge/architecture";

export const Route = createFileRoute("/architecture")({
  head: () => ({
    meta: [
      { title: "Architecture & Policy — LexForge" },
      { name: "description", content: "Template-based architecture and policy drafts for each detected conflict." },
      { property: "og:title", content: "Architecture & Policy — LexForge" },
      { property: "og:description", content: "Draft workarounds that need legal review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Architecture,
});

function Flow({ steps }: { steps: string[] }) {
  return (
    <ol aria-label="Data flow" className="flex flex-wrap items-center gap-2">
      {steps.map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className="rounded-sm border border-primary/60 bg-primary/10 px-3 py-2 font-mono text-xs">{s}</span>
          {i < steps.length - 1 ? <span aria-hidden="true" className="text-primary">→</span> : null}
        </li>
      ))}
    </ol>
  );
}

function Block({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</h4>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
}

function Proposal({ p }: { p: ArchitectureProposal }) {
  return p.safe ? (
    <div className="space-y-4">
      <Flow steps={p.dataFlow} />
      <div className="grid gap-4 md:grid-cols-2">
        <Block title="Storage" items={p.storage} />
        <Block title="Access control" items={p.accessControl} />
        <Block title="Audit" items={p.audit} />
        <Block title="Encryption" items={p.encryption} />
        <Block title="Policy changes" items={p.policyChanges} />
        <Block title="Risks" items={p.risks} />
      </div>
    </div>
  ) : (
    <p role="status" className="rounded-sm border border-destructive/50 bg-destructive/10 p-3 text-sm">
      <strong>No safe workaround.</strong> {p.reasonIfUnsafe}
    </p>
  );
}

function Architecture() {
  const { corpus, analysis } = useLexForge();
  const fictional = corpus.clauses.some((c) => c.isFictional);
  return (
    <>
      <PageHeader title="Architecture & Policy" intro="Drafts come from fixed templates, not generated text. Each one needs legal review before use; conflicts that touch a mandatory right get no workaround." fictional={fictional} />
      {corpus.clauses.length === 0 ? <NoCorpus /> : !analysis ? <NoAnalysis /> : analysis.conflicts.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">No conflicts, so no architecture changes are proposed.</p>
      ) : (
        <div className="space-y-6">
          {analysis.conflicts.map((c) => {
            const p = analysis.proposals.find((x) => x.conflictKey === c.key);
            if (!p) return null;
            return (
              <article key={c.key} className="rounded-md border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-base font-semibold">{c.requiring.id} vs {c.prohibiting.id} — {p.title}</h2>
                  <StatusBadge status={c.status} />
                  {p.safe ? <StatusBadge status="Needs legal review" /> : null}
                </div>
                <p className="mb-4 mt-1 text-sm text-muted-foreground">{c.nature}</p>
                <Proposal p={p} />
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
