import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { page, primaryButton } from "@/components/ui";
import { requirePupil } from "@/lib/pupil/auth";
import { getSessionSummary, PupilError } from "@/lib/pupil/service";

export const metadata: Metadata = { title: "Well done · Learno" };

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
    <>
      <p className="text-6xl" aria-hidden>
        🎉
      </p>
      <h1 className="text-3xl font-bold">Well done!</h1>
      {summary.type === "practice" ? (
        <p className="text-xl text-slate-700">
          You got {summary.correct} out of {summary.total} right, practising {summary.topics.join(", ")}.
        </p>
      ) : summary.type === "diagnostic" ? (
        <p className="text-xl text-slate-700">
          Thanks for finishing the starting check. Your practice is ready and picks the topics that will help you most.
        </p>
      ) : (
        <p className="text-xl text-slate-700">Thanks for finishing the final check. Your teacher will see how much you have grown.</p>
      )}
      <Link href="/home" className={primaryButton}>
        Back to home
      </Link>
    </>
  );
}
