import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CoachOrb } from "@/components/coach";
import { hero, lightButton, page } from "@/components/ui";
import { requirePupil } from "@/lib/pupil/auth";
import { getSessionSummary, PupilError } from "@/lib/pupil/service";

export const metadata: Metadata = { title: "Well done" };

export default function DonePage(props: PageProps<"/session/[id]/done">) {
  return (
    <main className={`${page} justify-center`}>
      <Suspense fallback={<p className="text-lg text-slate-500">Loading…</p>}>
        <DoneContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function DoneContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pupil = await requirePupil();
  let summary;
  try {
    summary = await getSessionSummary(pupil, id);
  } catch (error) {
    if (error instanceof PupilError) redirect("/home");
    throw error;
  }
  return (
    <section className={`${hero} flex flex-col gap-5 text-center`}>
      <div className="flex items-center justify-center gap-3" aria-hidden>
        <span className="text-5xl">🎉</span>
        <CoachOrb size={84} mood="happy" />
      </div>
      <h1 className="text-4xl font-semibold">Well done!</h1>
      {summary.type === "practice" ? (
        <p className="text-xl text-white/90">
          You got {summary.correct} out of {summary.total} right, practising {summary.topics.join(", ")}.
        </p>
      ) : summary.type === "diagnostic" ? (
        <p className="text-xl text-white/90">
          Thanks for finishing the starting check. Your practice is ready and picks the topics that will help you most.
        </p>
      ) : (
        <p className="text-xl text-white/90">Thanks for finishing the final check. Your teacher will see how much you have grown.</p>
      )}
      <Link href="/home" className={lightButton}>
        Back to home
      </Link>
    </section>
  );
}
