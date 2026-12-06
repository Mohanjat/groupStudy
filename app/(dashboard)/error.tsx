"use client";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <div className="mx-auto max-w-lg py-16 text-center"><h2 className="font-heading text-xl font-bold">We couldn't load this page</h2><p className="mt-2 text-sm text-muted-foreground">Check your connection and try again.</p><Button className="mt-4" onClick={reset}>Try again</Button></div>;
}
