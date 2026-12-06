"use client";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Camera, LogOut, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { PageHeader } from "@/components/app/PageHeader";
import { ThemeToggle } from "@/components/app/ThemeToggle";
import { useAppData } from "@/lib/AppDataContext";
import { useAuth } from "@/lib/AuthContext";
import { deleteAccount, saveProfile } from "@/lib/actions-client";
import { STUDY_DAYS, TIMEZONES, initialsOf } from "@/lib/study";
import { cn } from "@/lib/utils";

const emptyForm = {
  full_name: "",
  avatar_url: "",
  city: "",
  timezone: "Asia/Kolkata",
  profession: "",
  interests: [],
  career_goal: "",
  target_role: "",
  daily_target_hours: 4,
  study_days: [],
  show_logs_to_group: true,
  show_goals_to_group: true,
  notify_group_activity: true,
  notify_daily_reminder: true,
  reminder_time: "20:00",
  notify_weekly_summary: true,
};

export function ProfilePage() {
  const { profile, user, refresh } = useAppData();
  const { logout } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [interests, setInterests] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({ ...emptyForm, ...profile, interests: profile.interests || [], study_days: profile.study_days || [] });
    setInterests((profile.interests || []).join(", "));
  }, [profile]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: (payload) => saveProfile({ data: payload }),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      await refresh();
      toast.success("Profile saved");
    },
    onError: (e) => toast.error(e?.message || "Could not save your profile"),
  });

  const removeAccount = useMutation({
    mutationFn: () => deleteAccount(),
    onSuccess: async () => {
      toast.success("Your account was deleted");
      await logout();
    },
    onError: (e) => toast.error(e?.message || "Could not delete your account"),
  });

  const toggleDay = (day) => {
    const days = form.study_days.includes(day)
      ? form.study_days.filter((d) => d !== day)
      : [...form.study_days, day];
    set("study_days", days);
  };

  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/profile/avatar", { method: "POST", body, credentials: "same-origin" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload that image");
      const { file_url } = result;
      set("avatar_url", file_url);
      toast.success("Photo uploaded. Save to keep it.");
    } catch (e) {
      toast.error(e?.message || "Could not upload that image");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const submit = (e) => {
    e.preventDefault();
    save.mutate({
      ...form,
      full_name: form.full_name.trim(),
      daily_target_hours: Number(form.daily_target_hours) || 4,
      interests: interests
        .split(",")
        .map((i) => i.trim())
        .filter(Boolean)
        .slice(0, 12),
      onboarding_complete: true,
    });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile & settings" subtitle="Your rhythm, your privacy, your crew." />

      <form onSubmit={submit} className="space-y-4">
        <section className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-sm font-bold text-foreground">
              {form.avatar_url ? (
                <img src={form.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsOf(form.full_name, user?.email)
              )}
            </span>
            <div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1.5 text-[11px] font-semibold text-foreground">
                <Camera className="h-3.5 w-3.5" />
                {uploading ? "Uploading…" : "Change photo"}
                <input type="file" accept="image/*" className="hidden" onChange={uploadAvatar} disabled={uploading} />
              </label>
              <p className="mt-1 text-[11px] text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="full-name">Full name</Label>
              <Input id="full-name" value={form.full_name} onChange={(e) => set("full_name", e.target.value)} maxLength={80} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="city">City</Label>
              <Input id="city" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Bengaluru" maxLength={80} />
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
            <div className="space-y-1.5">
              <Label htmlFor="profession">Profession</Label>
              <Input
                id="profession"
                value={form.profession}
                onChange={(e) => set("profession", e.target.value)}
                placeholder="Software developer"
                maxLength={80}
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Learning path</h2>
          <div className="mt-3 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="career-goal">Primary career goal</Label>
              <Input
                id="career-goal"
                value={form.career_goal}
                onChange={(e) => set("career_goal", e.target.value)}
                placeholder="Crack a product-based company interview"
                maxLength={240}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="target-role">Target role</Label>
                <Input
                  id="target-role"
                  value={form.target_role}
                  onChange={(e) => set("target_role", e.target.value)}
                  placeholder="Backend engineer"
                  maxLength={120}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="daily-target">Daily study target (hours)</Label>
                <Input
                  id="daily-target"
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
              <Label htmlFor="interests">Learning interests</Label>
              <Input
                id="interests"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="DSA, system design, SQL"
              />
              <p className="text-[11px] text-muted-foreground">Separate with commas.</p>
            </div>
            <div>
              <Label>Preferred study days</Label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {STUDY_DAYS.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={cn(
                      "chip rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors",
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
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Privacy</h2>
          <div className="mt-2 space-y-3">
            {[
              { key: "show_logs_to_group", label: "Share my study logs", hint: "Your sessions appear in your crew feed." },
              { key: "show_goals_to_group", label: "Share my goals", hint: "Shared goals are visible on your crew page." },
            ].map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">{item.hint}</p>
                </div>
                <Switch checked={!!form[item.key]} onCheckedChange={(v) => set(item.key, v)} />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Notifications</h2>
          <div className="mt-2 space-y-3">
            {[
              { key: "notify_group_activity", label: "Crew activity", hint: "When a friend logs a session." },
              { key: "notify_daily_reminder", label: "Daily reminder", hint: "A nudge if you haven't logged today." },
              { key: "notify_weekly_summary", label: "Weekly summary", hint: "Your week, every Sunday." },
            ].map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-foreground">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">{item.hint}</p>
                </div>
                <Switch checked={!!form[item.key]} onCheckedChange={(v) => set(item.key, v)} />
              </div>
            ))}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-foreground">Reminder time</p>
                <p className="text-[11px] text-muted-foreground">In your local timezone.</p>
              </div>
              <Input
                type="time"
                value={form.reminder_time}
                onChange={(e) => set("reminder_time", e.target.value)}
                className="h-9 w-[120px]"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button type="submit" disabled={save.isPending}>
              <Save className="mr-1.5 h-3.5 w-3.5" />
              {save.isPending ? "Saving…" : "Save changes"}
            </Button>
            <ThemeToggle withLabel />
          </div>
          <Button type="button" variant="outline" onClick={() => logout()}>
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>

        <section className="rounded-xl border border-destructive/30 bg-card p-4">
          <h2 className="font-heading text-sm font-semibold text-foreground">Delete account</h2>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Removes your profile, study sessions, goals, daily check-ins, notifications and crew memberships.
          </p>
          <Button
            type="button"
            variant="destructive"
            className="mt-3"
            onClick={() => setDeleteOpen(true)}
            disabled={removeAccount.isPending}
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            {removeAccount.isPending ? "Deleting…" : "Delete account"}
          </Button>
        </section>
      </form>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              Your profile, study sessions, goals, daily check-ins, notifications and crew memberships will be removed,
              and you will be signed out. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep my account</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();
                removeAccount.mutate();
              }}
            >
              {removeAccount.isPending ? "Deleting…" : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
