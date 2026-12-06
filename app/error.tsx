"use client";
import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-6 text-center"><h1 className="font-heading text-2xl font-bold">Something went wrong</h1><p className="text-sm text-muted-foreground">We couldn't load this page. Please try again.</p><div className="flex gap-2"><Button onClick={reset}>Try again</Button><Button asChild variant="outline"><Link href="/">Home</Link></Button></div></main>;
}
