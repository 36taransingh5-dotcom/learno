import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutPupil, startSessionAction } from "@/app/actions/pupil";
import { fillDemoCheckAction } from "@/app/actions/demo";
import { DemoBanner } from "@/components/demo-buttons";
import { card, hero, lightButton, page, primaryButton, secondaryButton } from "@/components/ui";
import { Wordmark } from "@/components/wordmark";
import { COACH_NAME, CoachOrb } from "@/components/coach";
import { isDemoGroup } from "@/lib/demo/service";
import type { Band } from "@/lib/mastery";
import { requirePupil } from "@/lib/pupil/auth";
import { getPupilHome, HOME_NOTICES } from "@/lib/pupil/service";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Home" };

export default function HomePage(props: PageProps<"/home">) {
  return (
    <main className={page}>
      <Suspense fallback={<p className="text-lg text-slate-500">Loading…</p>}>
        <HomeContent searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

const BAND_STYLE: Record<Band, { label: string; className: string }> = {
  none: { label: "Not tried yet", className: "bg-slate-100 text-slate-600" },
  red: { label: "Keep going", className: "bg-rose-100 text-rose-800" },
  amber: { label: "Growing", className: "bg-amber-100 text-amber-900" },
  green: { label: "Secure", className: "bg-emerald-100 text-emerald-900" },
};

function StartButton({ type, label, variant = "primary" }: { type: string; label: string; variant?: "primary" | "secondary" | "light" }) {
  return (
    <form action={startSessionAction}>
      <input type="hidden" name="type" value={type} />
      <button type="submit" className={variant === "light" ? lightButton : variant === "secondary" ? secondaryButton : primaryButton}>
        {label}
      </button>
    </form>
  );
}

async function HomeContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pupil = await requirePupil();
  const [home, params, demo] = await Promise.all([getPupilHome(pupil), searchParams, isDemoGroup(pupil.groupId)]);
  const notice = typeof params.notice === "string" ? (HOME_NOTICES[Number(params.notice)] ?? null) : null;

  return (
    <>
      <header className="flex items-center justify-between">
        <Wordmark href="/home" />
        <form action={signOutPupil}>
          <button className="text-sm text-slate-600 underline">Not you?</button>
        </form>
      </header>
      <h1 className="text-3xl font-semibold">Hi, {home.label}</h1>

      {demo && (
        <DemoBanner>
          {home.diagnostic !== "done" && (
            <form action={fillDemoCheckAction} className="mt-3">
              <button type="submit" className={secondaryButton}>
                Skip the starting check
              </button>
              <p className="mt-2 text-sm text-indigo-900">Fills in the 20 questions with made-up answers, so practice opens straight away.</p>
            </form>
          )}
        </DemoBanner>
      )}

      {notice && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900">
          {notice}
        </p>
      )}

      {home.diagnostic !== "done" ? (
        <section className={hero}>
          <h2 className="mb-2 text-2xl font-semibold">Starting check</h2>
          <p className="mb-5 text-white/90">
            About 10 minutes, 20 questions. It is fine not to know some answers: this helps us pick the right practice for you.
          </p>
          <StartButton type="diagnostic" label={home.diagnostic === "in-progress" ? "Carry on" : "Start"} variant="light" />
        </section>
      ) : (
        <>
          <section className={hero}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CoachOrb size={40} />
                <h2 className="text-2xl font-semibold">Practice</h2>
              </div>
              <p className="rounded-full bg-white/20 px-3 py-1 font-medium" aria-label={`Streak: ${home.streak} days`}>
                🔥 {home.streak} day{home.streak === 1 ? "" : "s"}
              </p>
            </div>
            <p className="mb-5 text-white/90">
              8 questions on the topics that will help you most. Stuck? Ask {COACH_NAME}, your AI coach, for a hint. {home.practiceThisWeek} done this week.
            </p>
            <StartButton
              type="practice"
              label={home.openSessionType === "practice" ? "Carry on practising" : "Practise now"}
              variant="light"
            />
          </section>

          {home.postTest === "open" && (
            <section className={card}>
              <h2 className="mb-2 text-xl font-semibold">Final check</h2>
              <p className="mb-4 text-slate-700">Like the starting check. See how much you have grown!</p>
              <StartButton type="post_test" label={home.openSessionType === "post_test" ? "Carry on" : "Start"} variant="secondary" />
            </section>
          )}

          <section className={card} aria-labelledby="progress-heading">
            <h2 id="progress-heading" className="mb-3 text-xl font-semibold">
              Your topics
            </h2>
            <ul className="flex flex-col gap-2">
              {home.topics.map((t) => (
                <li key={t.slug} className="flex items-center justify-between gap-3">
                  <span>{t.name}</span>
                  <span className={`rounded-full px-3 py-1 text-sm font-medium ${BAND_STYLE[t.band].className}`}>
                    {BAND_STYLE[t.band].label}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
      <p className="text-center text-sm text-slate-500">
        <Link href="/" className="underline">
          About {APP_NAME}
        </Link>
      </p>
    </>
  );
}
