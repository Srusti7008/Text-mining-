import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import CursorGlow from "@/components/effects/CursorGlow";

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div />
        <nav className="hidden md:flex items-center gap-6 text-sm">
          <a href="#features" className="text-muted-foreground hover:text-foreground">Features</a>
          <a href="#upload" className="text-muted-foreground hover:text-foreground">Upload</a>
          <a href="#analytics" className="text-muted-foreground hover:text-foreground">Analytics</a>
          <a href="#chat" className="text-muted-foreground hover:text-foreground">LLM Chat</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" className="hidden sm:inline-flex">
            <a href="#upload">Get Started</a>
          </Button>
          <Button asChild>
            <a href="#chat">Open Chat</a>
          </Button>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="container py-8 text-sm text-muted-foreground flex items-center justify-center gap-4">
        <div className="flex items-center gap-4">
          <a className="hover:text-foreground" href="#features">Features</a>
          <a className="hover:text-foreground" href="#analytics">Analytics</a>
          <a className="hover:text-foreground" href="#chat">Chat</a>
        </div>
      </div>
    </footer>
  );
}

export default function Layout({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("min-h-screen flex flex-col", className)}>
      <CursorGlow />
      <div aria-hidden className="aurora-bg">
        <div className="absolute -inset-32">
          <div className="aurora-blob absolute left-[-10%] top-[-10%] h-[60rem] w-[60rem] rounded-full bg-[radial-gradient(circle_at_center,theme(colors.brand.from)_0%,transparent_60%)]" />
          <div className="aurora-blob absolute right-[-10%] top-[10%] h-[60rem] w-[60rem] rounded-full bg-[radial-gradient(circle_at_center,theme(colors.brand.to)_0%,transparent_60%)] animation-delay-7000" />
          <div className="aurora-blob absolute left-1/3 bottom-[-20%] h-[50rem] w-[50rem] rounded-full bg-[radial-gradient(circle_at_center,theme(colors.primary.DEFAULT)_0%,transparent_60%)] animation-delay-3000" />
        </div>
      </div>
      <div aria-hidden className="grain-overlay" />
      <div aria-hidden className="grid-overlay" />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
