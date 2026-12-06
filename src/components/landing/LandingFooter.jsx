import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LandingFooter() {
  return (
    <footer className="bg-background">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-border py-12 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-xl font-bold tracking-tight text-foreground">
              Your crew is already studying.
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Create a private group, share the invite code, and start tomorrow together.
            </p>
          </div>
          <Button asChild size="lg" className="h-11 px-5">
            <Link href="/register">
              Get started free
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 py-7 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-[11px] font-bold text-primary-foreground">
              FC
            </span>
            <span className="font-heading text-sm font-semibold text-foreground">FocusCrew</span>
            <span className="text-xs text-muted-foreground">Study together. Grow together.</span>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-muted-foreground">
            <a href="#features" className="transition-colors hover:text-foreground">Features</a>
            <a href="#how" className="transition-colors hover:text-foreground">How it works</a>
            <Link href="/login" className="transition-colors hover:text-foreground">Sign in</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
