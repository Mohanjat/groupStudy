const paths = [
  {
    initials: "SD",
    name: "The developer",
    goal: "Product company interviews",
    tags: ["DSA", "System design", "React & Next.js"],
    hours: "4h daily target",
  },
  {
    initials: "DE",
    name: "The data engineer",
    goal: "End-to-end data pipelines",
    tags: ["SQL", "Python", "Spark & AWS"],
    hours: "3h daily target",
  },
  {
    initials: "CE",
    name: "The exam aspirant",
    goal: "Competitive examinations",
    tags: ["Quant", "Reasoning", "Mock tests"],
    hours: "6h daily target",
  },
];

export function PersonaStrip() {
  return (
    <section id="crew" className="border-b border-border bg-background">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Different paths, one crew</p>
            <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Nobody has to be studying the same thing
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Each member keeps their own goals, subjects and target hours. The crew only shares the part that matters:
            showing up.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {paths.map((p) => (
            <div key={p.name} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-secondary text-xs font-bold text-foreground">
                  {p.initials}
                </span>
                <div>
                  <p className="font-heading text-sm font-semibold text-foreground">{p.name}</p>
                  <p className="text-xs text-muted-foreground">{p.hours}</p>
                </div>
              </div>
              <p className="mt-4 text-sm font-medium text-foreground">{p.goal}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}