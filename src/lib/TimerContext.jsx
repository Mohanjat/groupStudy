import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { saveSession } from "@/lib/actions-client";
import { notifyFocusStart } from "@/lib/groups-client";
import { useAppData } from "@/lib/AppDataContext";
import { nowTime, todayKey } from "@/lib/study";

const STORAGE_KEY = "focuscrew-timer-v1";

const TimerContext = createContext(null);

function addMinutes(time, minutes) {
  const [h, m] = String(time).split(":").map(Number);
  const total = (h * 60 + m + minutes) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function timerPayload(session, totalMs) {
  const minutes = Math.min(1439, Math.max(1, Math.round(totalMs / 60000)));
  return {
    data: {
      ...(session.savedSessionId ? { id: session.savedSessionId } : {}),
      date: session.date,
      start_time: session.startTime,
      end_time: addMinutes(session.startTime, minutes),
      subject: session.subject,
      topic: session.topic,
      notes: "",
      resource_url: "",
      source: "timer",
    },
    minutes,
  };
}

export function TimerProvider({ children }) {
  const { profile } = useAppData();
  const queryClient = useQueryClient();
  const [session, setSession] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const [startOpen, setStartOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSession(JSON.parse(raw));
    } catch {
      /* ignore malformed timer state */
    }
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore quota errors */
    }
  }, [session]);

  useEffect(() => {
    if (!session?.running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [session?.running]);

  const elapsedMs = session
    ? session.accumulatedMs + (session.running ? Math.max(0, now - session.runStartedAt) : 0)
    : 0;

  const value = useMemo(() => {
    const start = ({ subject, topic, targetMinutes }) => {
      const timezone = profile?.timezone || "Asia/Kolkata";
      setSession({
        subject,
        topic: topic || "",
        targetMinutes: Number(targetMinutes) || 60,
        date: todayKey(timezone),
        startTime: nowTime(timezone),
        accumulatedMs: 0,
        runStartedAt: Date.now(),
        running: true,
      });
      setNow(Date.now());
      setStartOpen(false);
      toast.success("Focus session started");
      void notifyFocusStart({ data: { subject: String(subject || "Study") } })
        .then(({ notified }) => { if (notified > 0) toast.success("Your crew has been notified"); })
        .catch(() => toast.error("Something went wrong. Please try again."));
    };

    const pause = async () => {
      if (!session?.running || saving) return;
      const pausedSession = {
        ...session,
        accumulatedMs: session.accumulatedMs + Math.max(0, Date.now() - session.runStartedAt),
        running: false,
      };
      const { data, minutes } = timerPayload(pausedSession, pausedSession.accumulatedMs);
      setSession(pausedSession);
      setSaving(true);
      try {
        const saved = await saveSession({ data });
        setSession((current) => current ? { ...current, savedSessionId: saved.id } : current);
        toast.success(`Focus paused · ${minutes} minute${minutes === 1 ? "" : "s"} added to today's log`);
        void queryClient.invalidateQueries().catch(() => {
          toast.error("Your session was saved, but today's totals could not refresh. Please reload.");
        });
      } catch {
        toast.error("Focus is paused, but the session could not be saved. Please try again.");
      } finally {
        setSaving(false);
      }
    };

    const resume = () => {
      setSession((s) => (s && !s.running ? { ...s, runStartedAt: Date.now(), running: true } : s));
      setNow(Date.now());
    };

    const cancel = () => {
      setSession(null);
      toast("Session discarded");
    };

    const finish = async () => {
      if (!session || saving) return;
      const totalMs = session.accumulatedMs + (session.running ? Date.now() - session.runStartedAt : 0);
      const { data, minutes } = timerPayload(session, totalMs);
      setSaving(true);
      try {
        await saveSession({ data });
        setSession(null);
        await queryClient.invalidateQueries();
        toast.success(`Logged ${minutes} minute${minutes === 1 ? "" : "s"} of ${session.subject}`);
      } catch {
        toast.error("Something went wrong. Please try again.");
      } finally {
        setSaving(false);
      }
    };

    return {
      session,
      elapsedMs,
      saving,
      start,
      pause,
      resume,
      cancel,
      finish,
      startOpen,
      setStartOpen,
      openStart: () => setStartOpen(true),
    };
  }, [session, elapsedMs, saving, startOpen, profile?.timezone, queryClient]);

  return <TimerContext.Provider value={value}>{children}</TimerContext.Provider>;
}

export function useTimer() {
  const value = useContext(TimerContext);
  if (!value) throw new Error("useTimer must be used inside TimerProvider");
  return value;
}

export function formatElapsed(ms) {
  const total = Math.floor((ms || 0) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
