"use client";

import { useActionState } from "react";
import { startPupilDemo, startTeacherDemo, type DemoState } from "@/app/actions/demo";
import { CoachOrb } from "@/components/coach";
import { APP_NAME } from "@/lib/brand";

/** Small pill: the demo is a side door, so it stays quieter than the main buttons. */
const demoButton =
  "block w-full rounded-full border border-slate-200 bg-white px-4 py-2.5 text-center text-base font-semibold text-slate-900 shadow-sm hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60";

function DemoButton({ action, label, busy }: { action: () => Promise<DemoState>; label: string; busy: string }) {
  const [state, run, pending] = useActionState<DemoState>(action, { error: null });
  return (
    <form action={run} className="flex flex-col gap-1.5">
      <button type="submit" disabled={pending} className={demoButton}>
        {pending ? busy : label}
      </button>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** One-click demos: a fresh pupil, or a teacher with a made-up class. No sign-up, deleted after 24 hours. */
export function DemoButtons({ show = "both" }: { show?: "both" | "pupil" | "teacher" }) {
  return (
    <div className={`grid gap-2 ${show === "both" ? "grid-cols-2" : "grid-cols-1"}`}>
      {show !== "teacher" && <DemoButton action={startPupilDemo} label="As a pupil" busy="Setting up…" />}
      {show !== "pupil" && <DemoButton action={startTeacherDemo} label="As a teacher" busy="Making a class…" />}
    </div>
  );
}

/** Compact "Try the demo" strip, for under a page's main actions. */
export function DemoStrip({ show = "both", text }: { show?: "both" | "pupil" | "teacher"; text: string }) {
  return (
    <section
      aria-labelledby="demo-heading"
      className="flex flex-col gap-3 rounded-[1.5rem] border border-dashed border-slate-300 bg-white/70 p-4 backdrop-blur-sm"
    >
      <div className="flex items-center gap-3">
        <CoachOrb size={36} className="shrink-0" />
        <div>
          <h2 id="demo-heading" className="text-base font-semibold">
            Just looking? Try the demo
          </h2>
          <p className="text-sm text-slate-600">{text}</p>
        </div>
      </div>
      <DemoButtons show={show} />
    </section>
  );
}

/** Shown on every demo screen. */
export function DemoBanner({ children }: { children?: React.ReactNode }) {
  return (
    <section role="note" className="rounded-[1.75rem] border border-indigo-200 bg-indigo-50 p-5 text-indigo-950">
      <p className="font-semibold">Demo mode</p>
      <p className="text-indigo-900">Made-up data for trying {APP_NAME}. It is deleted after 24 hours.</p>
      {children}
    </section>
  );
}
