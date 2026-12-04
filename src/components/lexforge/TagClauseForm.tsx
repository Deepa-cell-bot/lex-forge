import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLexForge } from "@/lib/lexforge/store";
import { clauseSchema } from "@/lib/lexforge/types";

const selectCls = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

export function TagClauseForm() {
  const { corpus, setCorpus } = useLexForge();
  const ref = useRef<HTMLTextAreaElement>(null);
  const [docId, setDocId] = useState("");
  const [passage, setPassage] = useState("");
  const [f, setF] = useState({ id: "", section: "", page: "", topic: "", effect: "requires", action: "", dataType: "", conditions: "", mandatoryRight: false });
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const doc = corpus.documents.find((d) => d.id === docId);

  const capture = () => {
    const el = ref.current;
    if (!el) return;
    const sel = el.value.slice(el.selectionStart, el.selectionEnd);
    if (!sel.trim()) { setMsg({ kind: "error", text: "Select a passage in the document text first." }); return; }
    setPassage(sel); setMsg(null);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!doc) { setMsg({ kind: "error", text: "Choose a document." }); return; }
    if (corpus.clauses.some((c) => c.id === f.id)) { setMsg({ kind: "error", text: `Clause id "${f.id}" already exists.` }); return; }
    const page = f.page.trim() ? Number(f.page) : undefined;
    const r = clauseSchema.safeParse({
      id: f.id, jurisdiction: doc.jurisdiction, document: doc.id, section: f.section,
      ...(page !== undefined ? { page } : {}),
      verbatimText: passage, topic: f.topic, effect: f.effect, action: f.action, dataType: f.dataType,
      conditions: f.conditions.split(",").map((s) => s.trim()).filter(Boolean),
      mandatoryRight: f.mandatoryRight, isFictional: doc.isFictional,
    });
    if (!r.success) { setMsg({ kind: "error", text: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }); return; }
    if (!doc.text.includes(r.data.verbatimText)) { setMsg({ kind: "error", text: "Passage is not an exact substring of the document." }); return; }
    setCorpus({ ...corpus, clauses: [...corpus.clauses, r.data] });
    setPassage(""); setF({ ...f, id: "", section: "", page: "" });
    setMsg({ kind: "ok", text: `Tagged ${r.data.id}.` });
  };

  const field = (k: "id" | "section" | "page" | "topic" | "action" | "dataType" | "conditions", label: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`tag-${k}`}>{label}</Label>
      <Input id={`tag-${k}`} value={f[k]} placeholder={hint} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="font-mono" />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md border border-border bg-card p-5" noValidate>
      <h2 className="font-semibold">2. Select an exact passage and tag it</h2>
      <div className="space-y-1.5">
        <Label htmlFor="tag-doc">Document</Label>
        <select id="tag-doc" className={selectCls} value={docId} onChange={(e) => { setDocId(e.target.value); setPassage(""); }}>
          <option value="">Select a document…</option>
          {corpus.documents.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
        </select>
      </div>
      {doc ? (
        <>
          <div className="space-y-1.5">
            <Label htmlFor="tag-source">Document text (read-only — select with mouse or Shift+arrow keys)</Label>
            <textarea id="tag-source" ref={ref} readOnly rows={8} value={doc.text} className="w-full rounded-md border border-input bg-background p-3 font-mono text-xs" />
            <Button type="button" variant="secondary" size="sm" onClick={capture}>Use selected passage</Button>
          </div>
          <div aria-live="polite" className="rounded-sm border border-dashed border-border p-3 font-mono text-xs">
            {passage ? `“${passage}”` : <span className="text-muted-foreground">No passage selected.</span>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {field("id", "Clause id", "e.g. JUR-3.2")}
            {field("section", "Section")}
            {field("page", "Page (optional)")}
            {field("topic", "Topic", "erasure")}
            {field("action", "Action", "delete")}
            {field("dataType", "Data type", "personal_data")}
            <div className="space-y-1.5">
              <Label htmlFor="tag-effect">Effect</Label>
              <select id="tag-effect" className={selectCls} value={f.effect} onChange={(e) => setF({ ...f, effect: e.target.value })}>
                <option value="requires">requires</option><option value="prohibits">prohibits</option>
              </select>
            </div>
            {field("conditions", "Conditions (comma separated)")}
            <label className="flex items-center gap-2 self-end pb-2 text-sm">
              <input type="checkbox" className="size-4 accent-primary" checked={f.mandatoryRight} onChange={(e) => setF({ ...f, mandatoryRight: e.target.checked })} />
              Mandatory right
            </label>
          </div>
        </>
      ) : null}
      {msg ? <p role={msg.kind === "error" ? "alert" : "status"} className={msg.kind === "error" ? "text-sm text-destructive" : "text-sm text-success"}>{msg.text}</p> : null}
      <Button type="submit" disabled={!doc}>Tag clause</Button>
    </form>
  );
}
