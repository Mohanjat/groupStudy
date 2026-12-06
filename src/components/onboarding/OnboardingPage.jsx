"use client";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAppData } from "@/lib/AppDataContext";
import { saveProfile } from "@/lib/actions-client";
import { STUDY_DAYS, TIMEZONES, initialsOf } from "@/lib/study";
import { cn } from "@/lib/utils";

export function OnboardingPage() {
  const { profile, user, isLoading } = useAppData();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    full_name: "",
    city: "",
    timezone: "Asia/Kolkata",
    profession: "",
    career_goal: "",
    target_role: "",
    daily_target_hours: 4,
    study_days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  });
  const [interests, setInterests] = useState("");

  useEffect(() => {
    if (!profile) return;
    setForm((f) => ({
      ...f,
      full_name: profile.full_name || user?.full_name || "",
      city: profile.city || "",
      timezone: profile.timezone || "Asia/Kolkata",
      profession: profile.profession || "",
      career_goal: profile.career_goal || "",
      target_role: profile.target_role || "",
      daily_target_hours: profile.daily_target_hours || 4,
      study_days: profile.study_days?.length ? profile.study_days : f.study_days,
    }));
    setInterests((profile.interests || []).join(", "));
  }, [profile, user?.full_name]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: () =>
      saveProfile({
        data: {
          ...form,
          daily_target_hours: Number(form.daily_target_hours) || 4,
          interests: interests
            .split(",")
            .map((i) => i.trim())
            .filter(Boolean)
            .slice(0, 12),
          onboarding_complete: true,
        },
      }),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ["dashboard"] });
      await queryClient.invalidateQueries();
      toast.success("You're set up. Go log something.");
      router.push("/dashboard");
    },
    onError: (e) => toast.error(e?.message || "Could not save your setup"),
  });

  if (isLoading) {
    return (
      <div className="mx-auto mt-16 h-64 max-w-lg animate-pulse rounded-xl border border-border bg-card" />
    );
  }

  return (
    <div className="mx-auto max-w-lg py-4">
      <div className="mb-4 flex items-center gap-2">
        {[0, 1].map((i) => (
          <span
            key={i}
            className={cn("h-1 flex-1 rounded-full transition-colors", step >= i ? "bg-primary" : "bg-border")}
          />
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center overflow-hidden rounded-full bg-secondary text-xs font-bold text-foreground">
            {form.avatar_url ? <img src={form.avatar_url} alt="" className="h-full w-full object-cover" /> : initialsOf(form.full_name, user?.email)}
          </span>
          <div>
            <h1 className="font-heading text-lg font-bold tracking-tight text-foreground">
              {step === 0 ? "Who's studying?" : "What's the plan?"}
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {step === 0 ? "Two short steps, then you're in." : "This shapes your dashboard targets."}
            </p>
          </div>
        </div>

        {step === 0 ? (
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ob-name">Full name</Label>
              <Input id="ob-name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={80} required />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-city">City</Label>
                <Input id="ob-city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Pune" maxLength={80} />
              </div>
              <div className="space-y-1.5">
                <Label>Timezone</Label>
                <Select value={form.timezone} onValueChange={(v) => set("timezone", v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ob-profession">What do you do right now?</Label>
              <Input
                id="ob-profession"
                value={form.profession}
                onChange={(e) => set("profession", e.target.value)}
                placeholder="Data analyst, student, backend dev…"
                maxLength={80}
              />
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ob-goal">Primary career goal</Label>
              <Input
                id="ob-goal"
                value={form.career_goal}
                onChange={(e) => set("career_goal", e.target.value)}
                placeholder="Switch into a data engineering role"
                maxLength={240}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ob-role">Target role</Label>
                <Input id="ob-role" value={form.target_role} onChange={(e) => set("target_role", e.target.value)} maxLength={120} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ob-target">Daily target (hours)</Label>
                <Input
                  id="ob-target"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  value={form.daily_target_hours}
                  onChange={(e) => set("daily_target_hours", Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ob-interests">Learning interests</Label>
              <Input
                id="ob-interests"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="DSA, SQL, Spark, system design"
              />
            </div>
            <div>
              <Label>Days you usually study</Label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {STUDY_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() =>
                      set(
                        "study_days",
                        form.study_days.includes(day)
                          ? form.study_days.filter((d) => d !== day)
                          : [...form.study_days, day],
                      )
                    }
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                      form.study_days.includes(day)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center justify-between">
          <Button variant="ghost" onClick={() => (step === 0 ? router.push("/dashboard") : setStep(0))}>
            {step === 0 ? "Skip for now" : "Back"}
          </Button>
          {step === 0 ? (
            <Button
              onClick={() => {
                if (!form.full_name.trim()) {
                  toast.error("Add your name first.");
                  return;
                }
                setStep(1);
              }}
            >
              Continue <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button onClick={() => save.mutate()} disabled={save.isPending}>
              <Check className="mr-1.5 h-3.5 w-3.5" />
              {save.isPending ? "Saving…" : "Finish setup"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
