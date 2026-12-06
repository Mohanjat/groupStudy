import { redirect } from "next/navigation";
import { getCurrentUser } from "@db/auth/session";
import { AppShell } from "@/components/app/AppShell";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?returnTo=${encodeURIComponent("/dashboard")}`);
  return <AppShell>{children}</AppShell>;
}
