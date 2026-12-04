import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { EvidencePanel } from "@/components/lexforge/EvidencePanel";
import { NoAnalysis, NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { StatusBadge } from "@/components/lexforge/StatusBadge";
import { Button } from "@/components/ui/button";
import { useLexForge } from "@/lib/lexforge/store";
import type { Conflict } from "@/lib/lexforge/types";

export const Route = createFileRoute("/matrix")({
  head: () => ({
    meta: [
      { title: "Conflict Matrix — LexForge" },
      { name: "description", content: "Every detected conflict with both verbatim quotes and verification status." },
      { property: "og:title", content: "Conflict Matrix — LexForge" },
      { property: "og:description", content: "Detected regulatory conflicts with verbatim evidence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Matrix,
});

function Quote({ id, j, s, text }: { id: string; j: string; s: string; text: string }) {
  return (
    <figure className="rounded-sm border border-border border-l-2 border-l-primary bg-background/60 p-3">
      <figcaption className="font-mono text-xs font-medium text-primary">{id} · {j} {s}</figcaption>
      <blockquote className="mt-1.5 font-mono text-xs leading-relaxed text-foreground">“{text}”</blockquote>
    </figure>
  );
}

function Matrix() {
  const { corpus, analysis } = useLexForge();
  const [open, setOpen] = useState<Conflict | null>(null);
  const fictional = corpus.clauses.some((c) => c.isFictional);
  return (
    <>
      <PageHeader title="Conflict Matrix" intro="A conflict is recorded when one clause requires and another prohibits the same action on the same data type. Open a row to inspect its evidence." fictional={fictional} />
      {corpus.clauses.length === 0 ? <NoCorpus /> : !analysis ? <NoAnalysis /> : analysis.conflicts.length === 0 ? (
        <p role="status" className="rounded-md border border-border bg-card p-6 text-sm text-muted-foreground">No conflicts detected for the current feature.</p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full min-w-[960px] text-left text-sm">
            <caption className="sr-only">Detected conflicts</caption>
            <thead className="bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th scope="col" className="p-3 font-semibold">Requiring clause</th>
                <th scope="col" className="p-3 font-semibold">Prohibiting clause</th>
                <th scope="col" className="p-3 font-semibold">Nature</th>
                <th scope="col" className="p-3 font-semibold">Why both cannot be met</th>
                <th scope="col" className="p-3 font-semibold">Status</th>
                <th scope="col" className="p-3 font-semibold"><span className="sr-only">Evidence</span></th>
              </tr>
            </thead>
            <tbody>
              {analysis.conflicts.map((c) => (
                <tr key={c.key} className="border-t border-border align-top transition-colors odd:bg-card/40 hover:bg-card">
                  <td className="w-1/5 p-3"><Quote id={c.requiring.id} j={c.requiring.jurisdiction} s={c.requiring.section} text={c.requiring.verbatimText} /></td>
                  <td className="w-1/5 p-3"><Quote id={c.prohibiting.id} j={c.prohibiting.jurisdiction} s={c.prohibiting.section} text={c.prohibiting.verbatimText} /></td>
                  <td className="p-3 leading-relaxed">{c.nature}</td>
                  <td className="p-3 leading-relaxed text-muted-foreground">{c.status === "Insufficient evidence" ? "Blocked: a quote failed verification." : c.whyIncompatible}</td>
                  <td className="p-3"><StatusBadge status={c.status} /></td>
                  <td className="p-3"><Button size="sm" variant="outline" onClick={() => setOpen(c)}>Evidence</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <EvidencePanel conflict={open} onClose={() => setOpen(null)} />
    </>
  );
}
