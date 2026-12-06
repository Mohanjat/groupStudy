export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/60 px-6 py-10 text-center">
      {Icon && (
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-secondary text-muted-foreground">
          <Icon className="h-[18px] w-[18px]" />
        </span>
      )}
      <p className="mt-3 font-heading text-sm font-semibold text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}