"use client";
import { usePathname } from "next/navigation";
import { BackButton, isRootRoute } from "@/components/app/BackButton";

export function PageHeader({ title, subtitle, actions, children, back }) {
  const pathname = usePathname();
  const showBack = back ?? !isRootRoute(pathname);

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {showBack && <BackButton className="mb-2" />}
        <h1 className="font-heading text-[22px] font-bold tracking-tight text-foreground sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
        {children}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
