import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Globe2, GitCompareArrows, ListChecks, SearchX, FlaskConical, type LucideIcon } from "lucide-react";
import { NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { Button } from "@/components/ui/button";
import { SampleLoadFeedback } from "@/components/lexforge/SampleLoadFeedback";
import { useLexForge } from "@/lib/lexforge/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Command Center — LexForge" },
      { name: "description", content: "Live counts of jurisdictions, documents, clauses, conflicts and evidence gaps." },
      { property: "og:title", content: "Command Center — LexForge" },
      { property: "og:description", content: "Cross-jurisdictional regulatory conflict resolver. No quote, no claim." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CommandCenter,
});

function Stat({ label, value, to, icon: Icon }: { label: string; value: string | number; to: "/corpus" | "/matrix" | "/amendments" | "/analyze"; icon: LucideIcon }) {
  return (
    <Link to={to} className="group flex min-w-0 flex-col rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/70 hover:bg-accent/40 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
        <Icon aria-hidden="true" className="size-4 shrink-0 text-primary" />
      </div>
      <div className="mt-3 break-words font-mono text-2xl font-semibold text-foreground group-hover:text-primary sm:text-3xl">{value}</div>
    </Link>
  );
}

function CommandCenter() {
  const { corpus, analysis, amendments, hydrated, resetSample } = useLexForge();
  const jurisdictions = new Set(corpus.clauses.map((c) => c.jurisdiction)).size;
  const gaps = analysis ? analysis.blocked.length + analysis.conflicts.filter((c) => c.status === "Insufficient evidence").length : 0;
  const latest = amendments[0];
  const fictional = corpus.clauses.some((c) => c.isFictional);

  return (
    <>
      <PageHeader title="Command Center" intro="Counts below come straight from the loaded corpus and the latest analysis — nothing is estimated." fictional={fictional} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button onClick={resetSample} disabled={!hydrated}>Load sample data</Button>
        <span className="text-sm text-warning">FICTIONAL: Demoland &amp; Testonia</span>
      </div>
      <SampleLoadFeedback />
      {!hydrated ? <p role="status" className="text-sm text-muted-foreground">Loading saved workspace…</p> : null}
      {corpus.clauses.length === 0 ? (
        <NoCorpus />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          <Stat icon={Globe2} label="Jurisdictions" value={jurisdictions} to="/corpus" />
          <Stat icon={FileText} label="Documents" value={corpus.documents.length} to="/corpus" />
          <Stat icon={ListChecks} label="Tagged clauses" value={corpus.clauses.length} to="/corpus" />
          <Stat icon={GitCompareArrows} label="Conflicts" value={analysis ? analysis.conflicts.length : "—"} to="/matrix" />
          <Stat icon={SearchX} label="Evidence gaps" value={analysis ? gaps : "—"} to="/analyze" />
          <Stat icon={FlaskConical} label="Latest amendment" value={latest ? `${latest.clauseId} (SIMULATED)` : "None"} to="/amendments" />
        </div>
      )}
      {analysis ? (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Conflict status breakdown</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-3">
            {(["Conflict under stated scenario", "Potential", "Insufficient evidence"] as const).map((s) => (
              <li key={s} className="flex items-center justify-between rounded-md border border-border bg-card px-4 py-3 text-sm">
                <span>{s}</span>
                <span className="font-mono font-semibold">{analysis.conflicts.filter((c) => c.status === s).length}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
