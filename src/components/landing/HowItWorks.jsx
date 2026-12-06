import { ClipboardList, Share2, TrendingUp } from "lucide-react";

const steps = [
  {
    icon: ClipboardList,
    step: "01",
    title: "Log the session",
    copy: "Run the focus timer or add it by hand. Subject, topic, start and end time. The math is done for you.",
  },
  {
    icon: Share2,
    step: "02",
    title: "Show your crew",
    copy: "Your sessions land in your group feed. Friends react, comment and keep the streak alive.",
  },
  {
    icon: TrendingUp,
    step: "03",
    title: "See the pattern",
    copy: "Weekly and monthly analytics show what you actually studied, and where consistency slipped.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="border-b border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">How it works</p>
            <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Three moves, every single day
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
              No streak guilt, no productivity theatre. Just a small, honest record of the work, shared with people
              doing the same thing in their own direction.
            </p>
          </div>

          <ol className="grid gap-4 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.step} className="rounded-lg border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-secondary text-foreground">
                    <s.icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="font-heading text-xs font-bold tracking-widest text-muted-foreground">
                    {s.step}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-[15px] font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.copy}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}