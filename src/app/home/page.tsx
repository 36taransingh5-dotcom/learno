import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutPupil, startSessionAction } from "@/app/actions/pupil";
import { card, page, primaryButton, secondaryButton } from "@/components/ui";
import type { Band } from "@/lib/mastery";
import { requirePupil } from "@/lib/pupil/auth";
import { getPupilHome, HOME_NOTICES } from "@/lib/pupil/service";

export const metadata: Metadata = { title: "Home · Learno" };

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

function StartButton({ type, label, primary = true }: { type: string; label: string; primary?: boolean }) {
  return (
    <form action={startSessionAction}>
      <input type="hidden" name="type" value={type} />
      <button type="submit" className={primary ? primaryButton : secondaryButton}>
        {label}
      </button>
    </form>
  );
}

async function HomeContent({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const pupil = await requirePupil();
  const [home, params] = await Promise.all([getPupilHome(pupil), searchParams]);
  const notice = typeof params.notice === "string" ? (HOME_NOTICES[Number(params.notice)] ?? null) : null;

  return (
    <>
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hi, {home.label}</h1>
        <form action={signOutPupil}>
          <button className="text-sm text-slate-500 underline">Not you?</button>
        </form>
      </header>

      {notice && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900">
          {notice}
        </p>
      )}

      {home.diagnostic !== "done" ? (
        <section className={card}>
          <h2 className="mb-2 text-xl font-semibold">Starting check</h2>
          <p className="mb-4 text-slate-700">
            About 10 minutes, 20 questions. It is fine not to know some answers: this helps us pick the right practice for you.
          </p>
          <StartButton type="diagnostic" label={home.diagnostic === "in-progress" ? "Carry on" : "Start"} />
        </section>
      ) : (
        <>
          <section className={card}>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-xl font-semibold">Practice</h2>
              <p className="text-slate-600" aria-label={`Streak: ${home.streak} days`}>
                🔥 {home.streak} day{home.streak === 1 ? "" : "s"}
              </p>
            </div>
            <p className="mb-4 text-slate-700">
              8 questions on the topics that will help you most. {home.practiceThisWeek} done this week.
            </p>
            <StartButton
              type="practice"
              label={home.openSessionType === "practice" ? "Carry on practising" : "Practise now"}
            />
          </section>

          {home.postTest === "open" && (
            <section className={card}>
              <h2 className="mb-2 text-xl font-semibold">Final check</h2>
              <p className="mb-4 text-slate-700">Like the starting check. See how much you have grown!</p>
              <StartButton type="post_test" label={home.openSessionType === "post_test" ? "Carry on" : "Start"} primary={false} />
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
          About Learno
        </Link>
      </p>
    </>
  );
}
