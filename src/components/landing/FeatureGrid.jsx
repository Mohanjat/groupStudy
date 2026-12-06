import { Timer, Target, Users, MessagesSquare, BarChart3, CalendarDays } from "lucide-react";

const features = [
  {
    icon: Timer,
    title: "A timer that logs itself",
    copy: "Start, pause, resume, finish. The session lands in your day with the duration already worked out.",
  },
  {
    icon: CalendarDays,
    title: "Sessions and daily timeline",
    copy: "Log past sessions, see them in order, and know exactly where your hours went. Overlaps get caught.",
  },
  {
    icon: Target,
    title: "Goals with real milestones",
    copy: "Turn a career goal into milestones, tick them off, and watch the progress bar actually move.",
  },
  {
    icon: Users,
    title: "Private crews",
    copy: "Invite-only groups with an invite code, a member list, shared announcements and a group leaderboard.",
  },
  {
    icon: MessagesSquare,
    title: "A feed worth opening",
    copy: "Reactions, encouragement and comments on the work your friends actually did today. Not noise.",
  },
  {
    icon: BarChart3,
    title: "Analytics that mean something",
    copy: "Daily bars, weekly trends, subject split and a consistency heatmap, for the week or the month.",
  },
];

export function FeatureGrid() {
  return (
    <section id="features" className="border-b border-border bg-background">
      <div className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Built for the long haul</p>
          <h2 className="mt-3 font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Everything a study crew needs, and nothing it doesn&apos;t
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            Different subjects, different cities, one shared rhythm. FocusCrew keeps the tracking honest and the
            encouragement genuine.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group rounded-lg border border-border bg-card p-5 transition-colors hover:border-primary/30"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-4 font-heading text-[15px] font-semibold text-foreground">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.copy}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}