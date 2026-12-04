import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { NoAnalysis, NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { StatusBadge } from "@/components/lexforge/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { simulate, type AmendmentRecord } from "@/lib/lexforge/amendment";
import { useLexForge } from "@/lib/lexforge/store";
import type { Conflict, Effect } from "@/lib/lexforge/types";

export const Route = createFileRoute("/amendments")({
  head: () => ({
    meta: [
      { title: "Amendment Simulator — LexForge" },
      { name: "description", content: "Inject a simulated amendment and see which conflicts appear, resolve or stay." },
      { property: "og:title", content: "Amendment Simulator — LexForge" },
      { property: "og:description", content: "Re-evaluate conflicts after a simulated amendment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Amendments,
});

const formSchema = z.object({
  clauseId: z.string().min(1, "Pick a clause"),
  newText: z.string().trim().min(10, "Amended text must be at least 10 characters").max(5000),
  newEffect: z.enum(["requires", "prohibits"]),
  newConditions: z.array(z.string().regex(/^[a-z0-9_]+$/, "Conditions use lowercase letters, digits and underscores")),
});

function ConflictList({ title, items }: { title: string; items: Conflict[] }) {
  return (
    <div className="rounded-md border border-border bg-background p-3">
      <h4 className="text-sm font-semibold">{title} <span className="font-mono text-muted-foreground">({items.length})</span></h4>
      <ul className="mt-1 space-y-1 text-xs">
        {items.length === 0 ? <li className="text-muted-foreground">None</li> : items.map((c) => (
          <li key={c.key} className="flex flex-wrap items-center gap-2 font-mono">{c.requiring.id} vs {c.prohibiting.id} <StatusBadge status={c.status} /></li>
        ))}
      </ul>
    </div>
  );
}

function RecordView({ r }: { r: AmendmentRecord }) {
  return (
    <article className="rounded-md border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="font-mono font-semibold">{r.clauseId}</h3>
        <span className="rounded-sm border border-primary px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider text-primary">SIMULATED</span>
        <time className="text-xs text-muted-foreground" dateTime={r.at}>{new Date(r.at).toLocaleString()}</time>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div><div className="text-xs uppercase tracking-wider text-muted-foreground">Before ({r.beforeEffect})</div><blockquote className="mt-1 font-mono text-xs">“{r.beforeText}”</blockquote></div>
        <div><div className="text-xs uppercase tracking-wider text-primary">After ({r.afterEffect}) — SIMULATED</div><blockquote className="mt-1 font-mono text-xs">“{r.afterText}”</blockquote></div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <ConflictList title="New" items={r.diff.added} />
        <ConflictList title="Resolved" items={r.diff.resolved} />
        <ConflictList title="Status changed" items={r.diff.statusChanged.map((s) => s.after)} />
        <ConflictList title="Unchanged" items={r.diff.unchanged} />
      </div>
      <p className="mt-3 text-sm"><span className="text-muted-foreground">Affected components:</span> {r.affectedComponents.join(", ") || "None"}</p>
    </article>
  );
}

function Amendments() {
  const { corpus, feature, analysis, amendments, addAmendment } = useLexForge();
  const [clauseId, setClauseId] = useState("");
  const [text, setText] = useState("");
  const [effect, setEffect] = useState<Effect>("requires");
  const [conds, setConds] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const pick = (id: string) => {
    setClauseId(id);
    const c = corpus.clauses.find((x) => x.id === id);
    if (c) { setText(c.verbatimText); setEffect(c.effect); setConds(c.conditions.join(", ")); }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = formSchema.safeParse({ clauseId, newText: text, newEffect: effect, newConditions: conds.split(",").map((s) => s.trim()).filter(Boolean) });
    if (!parsed.success) { setErrors(parsed.error.issues.map((i) => i.message)); return; }
    if (!feature) return;
    setErrors([]);
    const { corpus: next, record } = simulate(corpus, feature, parsed.data, crypto.randomUUID(), new Date().toISOString());
    addAmendment(next, record);
  };

  const latest = amendments[0];
  return (
    <>
      <PageHeader title="Amendment Simulator" intro="Edit a clause as if the law changed. The amended passage replaces the original in its source document, is labelled SIMULATED, and the pipeline re-runs automatically." fictional={corpus.clauses.some((c) => c.isFictional)} />
      {corpus.clauses.length === 0 ? <NoCorpus /> : !analysis ? <NoAnalysis /> : (
        <div className="space-y-8">
          <form onSubmit={submit} className="grid gap-4 rounded-md border border-border bg-card p-5 md:grid-cols-2" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="am-clause">Clause to amend</Label>
              <select id="am-clause" value={clauseId} onChange={(e) => pick(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="">Select a clause…</option>
                {corpus.clauses.map((c) => <option key={c.id} value={c.id}>{c.id} — {c.jurisdiction} {c.section}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="am-effect">Effect</Label>
              <select id="am-effect" value={effect} onChange={(e) => setEffect(e.target.value === "prohibits" ? "prohibits" : "requires")} className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="requires">requires</option>
                <option value="prohibits">prohibits</option>
              </select>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="am-text">Amended verbatim text</Label>
              <Textarea id="am-text" rows={3} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-sm" />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="am-conds">Conditions (comma separated)</Label>
              <Input id="am-conds" value={conds} onChange={(e) => setConds(e.target.value)} className="font-mono" />
            </div>
            {errors.length ? <ul role="alert" className="text-sm text-destructive md:col-span-2">{errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
            <div className="md:col-span-2"><Button type="submit">Inject simulated amendment</Button></div>
          </form>
          {latest ? (<section><h2 className="mb-3 text-lg font-semibold">Latest result</h2><RecordView r={latest} /></section>) : null}
          <section>
            <h2 className="mb-3 text-lg font-semibold">History</h2>
            {amendments.length === 0 ? <p className="text-sm text-muted-foreground">No amendments injected yet.</p> : (
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Amendment history</caption>
                <thead className="text-xs uppercase tracking-wider text-muted-foreground">
                  <tr><th scope="col" className="py-2">When</th><th scope="col">Clause</th><th scope="col">Effect</th><th scope="col">New</th><th scope="col">Resolved</th><th scope="col">Changed</th></tr>
                </thead>
                <tbody>
                  {amendments.map((a) => (
                    <tr key={a.id} className="border-t border-border">
                      <td className="py-2">{new Date(a.at).toLocaleString()}</td>
                      <td className="font-mono">{a.clauseId} (SIMULATED)</td>
                      <td>{a.beforeEffect} → {a.afterEffect}</td>
                      <td className="font-mono">{a.diff.added.length}</td>
                      <td className="font-mono">{a.diff.resolved.length}</td>
                      <td className="font-mono">{a.diff.statusChanged.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </>
  );
}
