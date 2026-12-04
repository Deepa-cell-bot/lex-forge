import { createFileRoute } from "@tanstack/react-router";
import { NoAnalysis, NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { StatusBadge } from "@/components/lexforge/StatusBadge";
import { useLexForge } from "@/lib/lexforge/store";

export const Route = createFileRoute("/rights")({
  head: () => ({
    meta: [
      { title: "Rights Guard — LexForge" },
      { name: "description", content: "Mandatory rights inserted verbatim into the policy spec, never weakened." },
      { property: "og:title", content: "Rights Guard — LexForge" },
      { property: "og:description", content: "Mandatory rights inserted verbatim into the policy spec." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RightsGuard,
});

function RightsGuard() {
  const { corpus, analysis } = useLexForge();
  const fictional = corpus.clauses.some((c) => c.isFictional);
  return (
    <>
      <PageHeader title="Rights Guard" intro="Every clause tagged as a mandatory right in the analysed jurisdictions is copied word for word into the spec. Rights without verified evidence are marked Unverified — never Compliant." fictional={fictional} />
      {corpus.clauses.length === 0 ? <NoCorpus /> : !analysis ? <NoAnalysis /> : analysis.rights.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">No mandatory rights are tagged in the selected jurisdictions.</p>
      ) : (
        <ol className="space-y-4">
          {analysis.rights.map((r) => (
            <li key={r.clause.id} className="rounded-md border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-mono text-sm font-semibold">{r.clause.id}</h2>
                <span className="text-sm text-muted-foreground">{r.clause.jurisdiction} · {r.clause.section} · {r.clause.topic.replace(/_/g, " ")}</span>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{r.reason}</p>
              <div className="mt-3 rounded-sm bg-background p-3">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Spec requirement (verbatim, must not be weakened)</div>
                <blockquote className="mt-1 font-mono text-sm leading-relaxed">“{r.specText}”</blockquote>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
