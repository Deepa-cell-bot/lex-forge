import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

const nav = [
  { to: "/", label: "Command Center" },
  { to: "/corpus", label: "Corpus" },
  { to: "/analyze", label: "Analyze" },
  { to: "/matrix", label: "Conflict Matrix" },
  { to: "/architecture", label: "Architecture & Policy" },
  { to: "/amendments", label: "Amendment Simulator" },
  { to: "/rights", label: "Rights Guard" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">
        Skip to content
      </a>
      <div role="note" className="border-b border-warning/40 bg-warning/10 px-4 py-1.5 text-center font-mono text-xs text-warning">
        Compliance-engineering draft, not formal legal counsel.
      </div>
      <header className="border-b border-border bg-sidebar">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 lg:flex-row lg:items-center lg:gap-8">
          <Link to="/" className="flex shrink-0 items-baseline gap-2 rounded-sm">
            <span className="font-mono text-lg font-bold tracking-tight text-primary">Lex<span className="text-foreground">Forge</span></span>
            <span className="hidden text-xs text-muted-foreground sm:inline">No quote, no claim.</span>
          </Link>
          <nav aria-label="Main" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: true }}
                className="shrink-0 whitespace-nowrap rounded-sm border-b-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground data-[status=active]:border-primary data-[status=active]:bg-accent data-[status=active]:font-medium data-[status=active]:text-accent-foreground"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:py-8">{children}</main>
      <footer className="border-t border-border px-4 py-4 text-center text-xs text-muted-foreground">
        Six rule-based pipeline stages run in your browser — they are not separate AI agents. Compliance-engineering draft, not formal legal counsel.
      </footer>
    </div>
  );
}
