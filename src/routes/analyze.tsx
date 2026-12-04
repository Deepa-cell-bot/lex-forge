import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { NoCorpus, PageHeader } from "@/components/lexforge/Notices";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { vocabulary } from "@/lib/lexforge/pipeline";
import { demoScenario } from "@/lib/lexforge/sample-corpus";
import { defaultFeature, useLexForge } from "@/lib/lexforge/store";
import { featureSchema, type Feature } from "@/lib/lexforge/types";

export const Route = createFileRoute("/analyze")({
  head: () => ({
    meta: [
      { title: "Analyze a feature — LexForge" },
      { name: "description", content: "Run a product feature through six rule-based pipeline stages." },
      { property: "og:title", content: "Analyze a feature — LexForge" },
      { property: "og:description", content: "Stage-by-stage regulatory findings for a product feature." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Analyze,
});

type ListKey = "jurisdictions" | "dataTypes" | "actions" | "scenarioConditions";

function CheckGroup({ legend, options, value, onChange }: { legend: string; options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="rounded-md border border-border p-3">
      <legend className="px-1 text-sm font-medium">{legend}</legend>
      {options.length === 0 ? <p className="text-xs text-muted-foreground">None in corpus.</p> : null}
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {options.map((o) => (
          <label key={o} className="flex items-center gap-2 font-mono text-sm">
            <input type="checkbox" className="size-4 accent-primary" checked={value.includes(o)}
              onChange={(e) => onChange(e.target.checked ? [...value, o] : value.filter((x) => x !== o))} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Analyze() {
  const { corpus, feature, setFeature, analysis } = useLexForge();
  const [draft, setDraft] = useState<Feature>(feature ?? defaultFeature);
  const [errors, setErrors] = useState<string[]>([]);
  useEffect(() => { if (feature) setDraft(feature); }, [feature]);
  const vocab = vocabulary(corpus);
  const set = (k: ListKey) => (v: string[]) => setDraft({ ...draft, [k]: v });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = featureSchema.safeParse(draft);
    if (!r.success) { setErrors(r.error.issues.map((i) => i.message)); return; }
    setErrors([]);
    setFeature(r.data);
  };

  if (corpus.clauses.length === 0) return (<><PageHeader title="Analyze" intro="Describe a feature to analyse." /><NoCorpus /></>);

  return (
    <>
      <PageHeader title="Analyze" intro="These are six rule-based pipeline stages, not separate AI agents. Each stage is a pure function you can audit." fictional={corpus.clauses.some((c) => c.isFictional)} />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={() => { setDraft(demoScenario); setErrors([]); }}>Load demo scenario</Button>
        <span className="text-sm text-warning">FICTIONAL: Demoland &amp; Testonia</span>
      </div>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Feature description</Label>
            <Textarea id="desc" rows={4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          </div>
          <CheckGroup legend="Jurisdictions" options={vocab.jurisdictions} value={draft.jurisdictions} onChange={set("jurisdictions")} />
          <CheckGroup legend="Data types" options={vocab.dataTypes} value={draft.dataTypes} onChange={set("dataTypes")} />
          <CheckGroup legend="Actions" options={vocab.actions} value={draft.actions} onChange={set("actions")} />
          <CheckGroup legend="Scenario conditions that hold" options={vocab.conditions} value={draft.scenarioConditions} onChange={set("scenarioConditions")} />
          {errors.length ? (
            <ul role="alert" className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          ) : null}
          <Button type="submit">Run pipeline</Button>
        </form>
        <section aria-label="Pipeline findings">
          {!analysis ? <p role="status" className="text-sm text-muted-foreground">Run the pipeline to see findings.</p> : (
            <ol className="space-y-3">
              {analysis.stages.map((s, i) => (
                <li key={s.name} className="rounded-md border border-border bg-card p-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs text-primary">STAGE {i + 1}</span>
                    <h2 className="font-semibold">{s.name}</h2>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{s.summary}</p>
                  {s.findings.length ? (
                    <ul className="mt-2 space-y-0.5 font-mono text-xs">{s.findings.map((f) => <li key={f}>— {f}</li>)}</ul>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
