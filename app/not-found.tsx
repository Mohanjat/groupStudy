import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 px-6 text-center"><p className="text-6xl font-semibold tracking-tight">404</p><p className="text-muted-foreground">The page you are looking for does not exist.</p><Button asChild><Link href="/">Start over</Link></Button></main>;
}
