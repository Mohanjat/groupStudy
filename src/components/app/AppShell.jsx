"use client";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AppDataProvider } from "@/lib/AppDataContext";
import { TimerProvider } from "@/lib/TimerContext";
import { Sidebar } from "@/components/app/Sidebar";
import { Topbar } from "@/components/app/Topbar";
import { MobileNav } from "@/components/app/MobileNav";
import { StartTimerDialog } from "@/components/app/StartTimerDialog";
import { useTimer } from "@/lib/TimerContext";

function TimerDialogHost() {
  const { startOpen, setStartOpen } = useTimer();
  return <StartTimerDialog open={startOpen} onOpenChange={setStartOpen} />;
}

// Forward navigations come in from the right, back navigations leave to the right.
const PAGE_VARIANTS = {
  enter: (direction) => ({ x: direction >= 0 ? 32 : -32, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction) => ({ x: direction >= 0 ? -24 : 24, opacity: 0 }),
};

export function AppShell({ children }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();

  const direction = useRef(1);

  return (
    <AppDataProvider>
      <TimerProvider>
        <TimerDialogHost />
        <div className="min-h-screen bg-background">
          <Sidebar />
          <div className="md:pl-16">
            <Topbar />
            <main className="mx-auto w-full max-w-[1240px] px-4 pb-safe-nav pt-5 sm:px-6">
              {reduceMotion ? (
                <div key={pathname} className="animate-in fade-in slide-in-from-bottom-2 duration-200">
                  {children}
                </div>
              ) : (
                <AnimatePresence mode="wait" initial={false} custom={direction.current}>
                  <motion.div
                    key={pathname}
                    custom={direction.current}
                    variants={PAGE_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.2, ease: "easeOut" }}
                  >
                    {children}
                  </motion.div>
                </AnimatePresence>
              )}
            </main>
          </div>
          <MobileNav />
        </div>
      </TimerProvider>
    </AppDataProvider>
  );
}
