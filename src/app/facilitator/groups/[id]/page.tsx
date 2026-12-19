import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { assignTopicAction, setPostTestAction } from "@/app/actions/facilitator";
import { DemoBanner } from "@/components/demo-buttons";
import { card } from "@/components/ui";
import { isDemoUser } from "@/lib/demo/service";
import { formatCode } from "@/lib/codes";
import { FacilitatorError, groupDashboard, requireFacilitator } from "@/lib/facilitator/service";
import type { Band } from "@/lib/mastery";
import { TOPICS } from "@/lib/topics";
import { AddPupilsForm, DeleteGroupForm } from "../../forms";

export const metadata: Metadata = { title: "Group" };

export default function GroupPage(props: PageProps<"/facilitator/groups/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-5">
      <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}

const CELL: Record<Band, { className: string; text: string; title: string }> = {
  none: { className: "bg-slate-100 text-slate-400", text: "–", title: "Not tried yet" },
  red: { className: "bg-rose-200 text-rose-900", text: "R", title: "Needs work" },
  amber: { className: "bg-amber-200 text-amber-900", text: "A", title: "Getting there" },
  green: { className: "bg-emerald-200 text-emerald-900", text: "G", title: "Secure" },
};

const pct = (x: number | null) => (x === null ? "–" : `${x}%`);
const signed = (x: number | null) => (x === null ? "–" : `${x > 0 ? "+" : ""}${x}`);

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await requireFacilitator();
  let d;
  try {
    d = await groupDashboard(f.db, id);
  } catch (error) {
    if (error instanceof FacilitatorError) redirect("/facilitator");
    throw error;
  }
  const demo = await isDemoUser(f.userId);
  const started = d.pupils.filter((p) => p.diagnosticDone).length;
  const sessionsThisWeek = d.pupils.reduce((s, p) => s + p.practiceThisWeek, 0);
  const assigned = TOPICS.find((t) => t.id === d.group.assignedTopicId);

  return (
    <>
      <nav className="text-sm">
        <Link href="/facilitator" className="text-indigo-700 underline">
          ← All groups
        </Link>
      </nav>
      {demo && (
        <DemoBanner>
          <p className="mt-2 text-indigo-900">
            These pupils and results are simulated. Every control works: open the final check, assign a topic, print codes or download the CSV.
          </p>
        </DemoBanner>
      )}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{d.group.name}</h1>
          <p className="text-slate-600">
            {d.pupils.length} pupils · {started} finished the starting check · {sessionsThisWeek} practice session{sessionsThisWeek === 1 ? "" : "s"} this week
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/facilitator/groups/${id}/codes`} className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold shadow-sm hover:bg-slate-50">
            Print codes
          </Link>
          <a href={`/facilitator/groups/${id}/export.csv`} className="rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold shadow-sm hover:bg-slate-50">
            Download CSV
          </a>
        </div>
      </header>

      <section className={card} aria-labelledby="grid-heading">
        <h2 id="grid-heading" className="mb-1 text-xl font-semibold">
          Topic grid
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          R needs work · A getting there · G secure (80%+ over at least 6 questions) · – not tried yet.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 bg-white text-left">
                  Pupil
                </th>
                {TOPICS.map((t, i) => (
                  <th key={t.slug} scope="col" className="min-w-16 align-bottom font-medium text-slate-700" title={t.name}>
                    <span className="block leading-tight">{t.name}</span>
                    {d.redCounts[i] > 0 && <span className="block text-xs text-rose-700">{d.redCounts[i]} R</span>}
                  </th>
                ))}
                <th scope="col" className="min-w-16 font-medium text-slate-700">
                  This week
                </th>
              </tr>
            </thead>
            <tbody>
              {d.pupils.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="sticky left-0 bg-white pr-2 text-left font-medium whitespace-nowrap">
                    {p.label}
                    <span className="block font-mono text-xs font-normal text-slate-500">{formatCode(p.code)}</span>
                  </th>
                  {p.bands.map((b, i) => (
                    <td key={i} className={`rounded text-center font-semibold ${CELL[b].className}`} title={`${TOPICS[i].name}: ${CELL[b].title}`}>
                      {CELL[b].text}
                    </td>
                  ))}
                  <td className="text-center">{p.practiceThisWeek}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-2 text-xl font-semibold">Focus topic</h2>
          <p className="mb-3 text-sm text-slate-600">
            Optional. Practice will include this topic for everyone, alongside each pupil&apos;s own weakest topic.
          </p>
          <form action={assignTopicAction} className="flex flex-wrap gap-2">
            <input type="hidden" name="groupId" value={id} />
            <select name="topicId" defaultValue={assigned?.id ?? ""} className="rounded-full border-2 border-slate-300 bg-white px-4 py-2" aria-label="Focus topic">
              <option value="">None (each pupil&apos;s weakest topics)</option>
              {TOPICS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <button className="rounded-full bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700">Save</button>
          </form>
        </section>

        <section className={card}>
          <h2 className="mb-2 text-xl font-semibold">Final check</h2>
          <p className="mb-3 text-sm text-slate-600">
            A parallel version of the starting check (same topics, new numbers). Open it at the end of the programme.
          </p>
          <form action={setPostTestAction}>
            <input type="hidden" name="groupId" value={id} />
            <input type="hidden" name="open" value={d.group.postTestOpen ? "false" : "true"} />
            <button className={d.group.postTestOpen ? "rounded-full border border-slate-200 bg-white px-4 py-2 font-semibold shadow-sm hover:bg-slate-50" : "rounded-full bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700"}>
              {d.group.postTestOpen ? "Close the final check" : "Open the final check"}
            </button>
          </form>
          {d.group.postTestOpen && <p className="mt-2 text-sm text-emerald-800">Open: pupils see it on their home screen.</p>}
        </section>
      </div>

      <section className={card} aria-labelledby="results-heading">
        <h2 id="results-heading" className="mb-1 text-xl font-semibold">
          Results: starting check vs final check
        </h2>
        <p className="mb-3 text-sm text-slate-600">
          For each pupil&apos;s 3 weakest topics in the starting check: percentage correct before and after.
          {d.summary.pupilsWithBoth > 0 && (
            <>
              {" "}
              Group average: {pct(d.summary.averagePre)} → {pct(d.summary.averagePost)} (
              <strong>{signed(d.summary.averageGain)} points</strong>, {d.summary.pupilsWithBoth} pupils).
            </>
          )}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-2">Pupil</th>
                <th>Weakest topics</th>
                <th>Before</th>
                <th>After</th>
                <th>Gain</th>
              </tr>
            </thead>
            <tbody>
              {d.pupils.map((p) => (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="py-2 font-medium">{p.label}</td>
                  <td>
                    {p.result.weakestTopics.length
                      ? p.result.weakestTopics.map((s) => TOPICS.find((t) => t.slug === s)!.name).join(", ")
                      : "Starting check not done"}
                  </td>
                  <td>{pct(p.result.preWeakPercent)}</td>
                  <td>{pct(p.result.postWeakPercent)}</td>
                  <td className="font-semibold">{signed(p.result.gain)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 text-xl font-semibold">More pupils</h2>
          <AddPupilsForm groupId={id} />
        </section>
        <section className={card}>
          <h2 className="mb-3 text-xl font-semibold">Delete this group</h2>
          <DeleteGroupForm groupId={id} name={d.group.name} />
        </section>
      </div>
    </>
  );
}
