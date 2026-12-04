import { useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLexForge } from "@/lib/lexforge/store";
import { documentSchema, MAX_UPLOAD_BYTES } from "@/lib/lexforge/types";

export function AddDocumentForm() {
  const { corpus, setCorpus } = useLexForge();
  const [jurisdiction, setJurisdiction] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "ok"; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (f.name.toLowerCase().endsWith(".pdf") || f.type === "application/pdf") {
      setMsg({ kind: "error", text: "PDF is not supported. Paste the text or upload a .txt file." });
      return;
    }
    if (!f.name.toLowerCase().endsWith(".txt")) { setMsg({ kind: "error", text: "Only .txt files are accepted." }); return; }
    if (f.size > MAX_UPLOAD_BYTES) { setMsg({ kind: "error", text: `File is larger than ${MAX_UPLOAD_BYTES / 1024} KB.` }); return; }
    setLoading(true);
    try {
      setText(await f.text());
      if (!title) setTitle(f.name.replace(/\.txt$/i, ""));
      setMsg({ kind: "ok", text: `Loaded ${f.name}.` });
    } catch {
      setMsg({ kind: "error", text: "Could not read that file." });
    } finally {
      setLoading(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = documentSchema.safeParse({ id: `doc-${Date.now()}`, jurisdiction, title, text, isFictional: false });
    if (!r.success) { setMsg({ kind: "error", text: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }); return; }
    setCorpus({ ...corpus, documents: [...corpus.documents, r.data] });
    setJurisdiction(""); setTitle(""); setText("");
    setMsg({ kind: "ok", text: `Added "${r.data.title}". Now tag clauses from it below.` });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-md border border-border bg-card p-5" noValidate>
      <h2 className="font-semibold">1. Add a source document</h2>
      <p className="text-xs text-muted-foreground">Paste text or upload a .txt file (max {MAX_UPLOAD_BYTES / 1024} KB). PDF is not supported.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label htmlFor="doc-j">Jurisdiction</Label><Input id="doc-j" value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="doc-t">Document title</Label><Input id="doc-t" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      </div>
      <div className="space-y-1.5"><Label htmlFor="doc-file">Upload .txt</Label><Input id="doc-file" type="file" accept=".txt,text/plain" onChange={onFile} /></div>
      <div className="space-y-1.5"><Label htmlFor="doc-text">Document text</Label><Textarea id="doc-text" rows={6} value={text} onChange={(e) => setText(e.target.value)} className="font-mono text-xs" /></div>
      {loading ? <p role="status" className="text-sm text-muted-foreground">Reading file…</p> : null}
      {msg ? <p role={msg.kind === "error" ? "alert" : "status"} className={msg.kind === "error" ? "text-sm text-destructive" : "text-sm text-success"}>{msg.text}</p> : null}
      <Button type="submit">Add document</Button>
    </form>
  );
}
