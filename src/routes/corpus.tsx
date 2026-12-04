import { createFileRoute } from "@tanstack/react-router";
import { AddDocumentForm } from "@/components/lexforge/AddDocumentForm";
import { FictionalLabel, NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { StatusBadge } from "@/components/lexforge/StatusBadge";
import { TagClauseForm } from "@/components/lexforge/TagClauseForm";
import { Button } from "@/components/ui/button";
import { SampleLoadFeedback } from "@/components/lexforge/SampleLoadFeedback";
import { useLexForge } from "@/lib/lexforge/store";
import { verifyClause } from "@/lib/lexforge/verifier";

export const Route = createFileRoute("/corpus")({
  head: () => ({
    meta: [
      { title: "Corpus — LexForge" },
      { name: "description", content: "Source documents and verbatim tagged clauses." },
      { property: "og:title", content: "Corpus — LexForge" },
      { property: "og:description", content: "Source documents and verbatim tagged clauses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CorpusPage,
});

function CorpusPage() {
  const { corpus, setCorpus, resetSample, clearCorpus, hydrated } = useLexForge();
  const fictional = corpus.clauses.some((c) => c.isFictional);
  return (
    <>
      <PageHeader title="Corpus" intro="Only passages tagged here can be quoted. Every quote is checked against its source document on every run." fictional={fictional} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button onClick={resetSample} disabled={!hydrated}>Load sample data</Button>
        <span className="text-sm text-warning">FICTIONAL: Demoland &amp; Testonia</span>
        <Button variant="outline" onClick={clearCorpus}>Clear corpus</Button>
      </div>
      <SampleLoadFeedback />
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Documents ({corpus.documents.length})</h2>
        {corpus.documents.length === 0 ? <NoCorpus /> : (
          <ul className="grid gap-3 md:grid-cols-2">
            {corpus.documents.map((d) => (
              <li key={d.id} className="rounded-md border border-border bg-card p-4">
                <div className="flex flex-wrap items-center gap-2"><span className="font-medium">{d.title}</span>{d.isFictional ? <FictionalLabel /> : null}</div>
                <div className="text-xs text-muted-foreground">{d.jurisdiction} · {d.text.length.toLocaleString()} characters · {corpus.clauses.filter((c) => c.document === d.id).length} clause(s)</div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Tagged clauses ({corpus.clauses.length})</h2>
        {corpus.clauses.length === 0 ? <p className="text-sm text-muted-foreground">No clauses tagged.</p> : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full min-w-[900px] text-left text-sm">
              <caption className="sr-only">Tagged clauses</caption>
              <thead className="bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th scope="col" className="p-3">Id</th><th scope="col" className="p-3">Source</th><th scope="col" className="p-3">Rule</th>
                  <th scope="col" className="p-3">Quote</th><th scope="col" className="p-3">Verification</th><th scope="col" className="p-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {corpus.clauses.map((c) => {
                  const v = verifyClause(corpus, c.id);
                  return (
                    <tr key={c.id} className="border-t border-border align-top">
                      <td className="p-3 font-mono">{c.id}{c.mandatoryRight ? <div className="text-xs text-primary">Mandatory right</div> : null}</td>
                      <td className="p-3">{c.jurisdiction}<div className="text-xs text-muted-foreground">{c.section}{c.page ? ` · p.${c.page}` : ""}</div>{c.isFictional ? <div className="mt-1"><FictionalLabel /></div> : null}</td>
                      <td className="p-3 font-mono text-xs">{c.effect} {c.action}<br />on {c.dataType}{c.conditions.length ? <><br />if {c.conditions.join(" + ")}</> : null}</td>
                      <td className="max-w-md p-3 font-mono text-xs">“{c.verbatimText}”</td>
                      <td className="p-3"><StatusBadge status={v.ok ? "Verified" : "Blocked"} /></td>
                      <td className="p-3"><Button size="sm" variant="ghost" aria-label={`Remove ${c.id}`} onClick={() => setCorpus({ ...corpus, clauses: corpus.clauses.filter((x) => x.id !== c.id) })}>Remove</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <AddDocumentForm />
        <TagClauseForm />
      </div>
    </>
  );
}
