import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { page } from "@/components/ui";
import { requirePupil } from "@/lib/pupil/auth";
import { getSessionView, PupilError } from "@/lib/pupil/service";
import { Player } from "./player";

export const metadata: Metadata = { title: "Questions · Learno" };

export default function SessionPage(props: PageProps<"/session/[id]">) {
  return (
    <main className={page}>
      <Suspense fallback={<p className="text-lg text-slate-500">Getting your questions ready…</p>}>
        <SessionContent params={props.params} />
      </Suspense>
    </main>
  );
}

async function SessionContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pupil = await requirePupil();
  let view;
  try {
    view = await getSessionView(pupil, id);
  } catch (error) {
    if (error instanceof PupilError) redirect("/home");
    throw error;
  }
  if (view.completed) redirect(`/session/${id}/done`);
  // Every question in the session is rendered on the server and sent at once (FR11: preload).
  return <Player initial={view} />;
}
