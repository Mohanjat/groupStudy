"use client";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const ROOT_ROUTES = new Set([
  "/dashboard",
  "/sessions",
  "/goals",
  "/feed",
  "/groups",
  "/leaderboard",
  "/analytics",
  "/calendar",
  "/notifications",
  "/profile",
  "/onboarding",
]);

export function isRootRoute(pathname) {
  return pathname === "/" || ROOT_ROUTES.has(pathname);
}

export function BackButton({ label = "Back", floating = false, className }) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back();
    else router.push("/dashboard");
  };

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={label}
      className={cn(
        floating
          ? "fixed left-3 z-50 inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground shadow-sm"
          : "inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:text-foreground",
        className,
      )}
      style={floating ? { top: "calc(env(safe-area-inset-top, 0px) + 0.75rem)" } : undefined}
    >
      <ArrowLeft className={floating ? "h-4 w-4" : "h-3.5 w-3.5"} />
      <span>{label}</span>
    </button>
  );
}
