import { createFileRoute, Link } from "@tanstack/react-router";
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

function Stat({ label, value, to }: { label: string; value: string | number; to: "/corpus" | "/matrix" | "/amendments" | "/analyze" }) {
  return (
    <Link to={to} className="group rounded-md border border-border bg-card p-5 transition-colors hover:border-primary">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-2 font-mono text-3xl font-semibold text-foreground group-hover:text-primary">{value}</div>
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
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <Stat label="Jurisdictions" value={jurisdictions} to="/corpus" />
          <Stat label="Documents" value={corpus.documents.length} to="/corpus" />
          <Stat label="Tagged clauses" value={corpus.clauses.length} to="/corpus" />
          <Stat label="Conflicts" value={analysis ? analysis.conflicts.length : "—"} to="/matrix" />
          <Stat label="Evidence gaps" value={analysis ? gaps : "—"} to="/analyze" />
          <Stat label="Latest amendment" value={latest ? `${latest.clauseId} (SIMULATED)` : "None"} to="/amendments" />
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
