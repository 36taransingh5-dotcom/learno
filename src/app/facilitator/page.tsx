import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutFacilitator } from "@/app/actions/facilitator";
import { DemoBanner, DemoStrip } from "@/components/demo-buttons";
import { card, hero } from "@/components/ui";
import { Wordmark } from "@/components/wordmark";
import { COACH_NAME, CoachOrb } from "@/components/coach";
import { isDemoUser } from "@/lib/demo/service";
import { getFacilitator, listGroups } from "@/lib/facilitator/service";
import { CreateGroupForm, LoginForm } from "./forms";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "For teachers" };

export default function FacilitatorPage(props: PageProps<"/facilitator">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-5">
      <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
        <Content searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Content({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [f, params] = await Promise.all([getFacilitator(), searchParams]);
  if (!f) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 pt-6">
        <section className={`${hero} flex flex-col gap-4`}>
          <Wordmark light />
          <h1 className="text-3xl font-semibold">{APP_NAME} for teachers and tutors</h1>
          <p className="text-lg text-white/90">
            Set up a group, hand out codes, and see which Year 7 topics each pupil needs. Free, no pupil data collected.
          </p>
        </section>
        {params.link === "expired" && (
          <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">
            That sign-in link has expired or was already used. Ask for a new one below.
          </p>
        )}
        <div className={card}>
          <LoginForm />
        </div>
        <DemoStrip show="teacher" text="See a sample class with made-up results. No email needed." />
      </div>
    );
  }
  const [groups, demo] = await Promise.all([listGroups(f.db), isDemoUser(f.userId)]);
  return (
    <>
      <nav className="flex items-center justify-between">
        <Wordmark href="/facilitator" />
      </nav>
      {demo && (
        <DemoBanner>
          <p className="mt-2 text-indigo-900">
            Open the demo class to see the results. Its pupil codes work too: try one at <Link href="/start" className="underline" target="_blank">/start</Link> in another tab.
          </p>
        </DemoBanner>
      )}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Your groups</h1>
        <form action={signOutFacilitator} className="flex items-center gap-3 text-sm text-slate-600">
          <span>{demo ? "Demo teacher" : f.email}</span>
          <button className="underline">Sign out</button>
        </form>
      </header>
      {params.deleted === "1" && (
        <p role="status" className="rounded-xl bg-emerald-50 p-3 text-emerald-900">
          Group deleted, with all its data.
        </p>
      )}
      {groups.length === 0 ? (
        <p className="text-slate-600">No groups yet. Create your first one below.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {groups.map((g) => (
            <li key={g.id}>
              <Link href={`/facilitator/groups/${g.id}`} className={`${card} block transition hover:-translate-y-0.5 hover:shadow-lg`}>
                <span className="block text-xl font-semibold">{g.name}</span>
                <span className="text-slate-600">{g.pupils} pupils</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 text-xl font-semibold">New group</h2>
          <CreateGroupForm />
        </section>
        <section className={`${card} flex flex-col gap-3`} aria-labelledby="ai-heading">
          <div className="flex items-center gap-3">
            <CoachOrb size={44} />
            <div>
              <h2 id="ai-heading" className="text-xl font-semibold">
                How {APP_NAME} uses AI
              </h2>
              <p className="text-sm text-slate-600">{COACH_NAME} is also the AI coach pupils meet in practice.</p>
            </div>
          </div>
          <ul className="flex flex-col gap-2 text-slate-700">
            <li>✦ {COACH_NAME} writes hints and explanations, in practice only. The starting and final checks have no AI.</li>
            <li>✓ Code marks every answer and picks every question. {COACH_NAME} is always given the correct answer.</li>
            <li>🔒 Pupils never type to {COACH_NAME}, and it never sees a name: only the question, the correct answer and what the pupil typed.</li>
            <li>🔍 Code checks each AI reply before a pupil sees it (no giving the answer away in a hint, no wrong answers). If a reply fails, pupils get a stored hint written in advance.</li>
          </ul>
        </section>
      </div>
    </>
  );
}
