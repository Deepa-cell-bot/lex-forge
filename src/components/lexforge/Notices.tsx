import { Link } from "@tanstack/react-router";

export function FictionalLabel() {
  return (
    <span className="inline-flex items-center rounded-sm border border-warning/60 bg-warning/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-warning">
      Fictional demonstration data
    </span>
  );
}

export function NoCorpus() {
  return (
    <div role="status" className="rounded-md border border-destructive/50 bg-destructive/10 p-6 text-center">
      <p className="font-mono text-sm font-semibold tracking-wide text-destructive">
        VERIFIED LEGAL CORPUS NOT AVAILABLE — ANALYSIS REQUIRES SOURCE DOCUMENTS.
      </p>
      <p className="mt-2 text-sm text-muted-foreground">
        Add documents and tag clauses on the <Link to="/corpus" className="text-primary underline">Corpus</Link> page.
      </p>
    </div>
  );
}

export function NoAnalysis() {
  return (
    <div role="status" className="rounded-md border border-border bg-card p-6 text-center text-sm text-muted-foreground">
      No analysis yet. Describe a feature on the <Link to="/analyze" className="text-primary underline">Analyze</Link> page.
    </div>
  );
}

export function PageHeader({ title, intro, fictional }: { title: string; intro: string; fictional?: boolean }) {
  return (
    <header className="mb-6 border-b border-border pb-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {fictional ? <FictionalLabel /> : null}
      </div>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{intro}</p>
    </header>
  );
}
