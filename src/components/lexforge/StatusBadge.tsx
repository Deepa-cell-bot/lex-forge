import { cn } from "@/lib/utils";

type Tone = "danger" | "warn" | "ok" | "muted" | "info";
const tones: Record<Tone, string> = {
  danger: "border-destructive/60 bg-destructive/15 text-destructive",
  warn: "border-warning/60 bg-warning/15 text-warning",
  ok: "border-success/60 bg-success/15 text-success",
  muted: "border-border bg-muted text-muted-foreground",
  info: "border-primary/60 bg-primary/15 text-primary",
};
const icons: Record<Tone, string> = { danger: "■", warn: "▲", ok: "✓", muted: "○", info: "●" };

export function toneFor(status: string): Tone {
  if (status === "Conflict under stated scenario" || status === "Unverified" || status === "Blocked") return "danger";
  if (status === "Potential" || status.startsWith("Needs")) return "warn";
  if (status === "Insufficient evidence") return "muted";
  if (status === "Verified evidence" || status === "Verified") return "ok";
  return "info";
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = toneFor(status);
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-xs font-medium", tones[tone], className)}>
      <span aria-hidden="true">{icons[tone]}</span>
      {status}
    </span>
  );
}
