import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOutFacilitator } from "@/app/actions/facilitator";
import { card } from "@/components/ui";
import { getFacilitator, listGroups } from "@/lib/facilitator/service";
import { CreateGroupForm, LoginForm } from "./forms";

export const metadata: Metadata = { title: "Facilitator · Learno" };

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
      <div className="mx-auto flex w-full max-w-md flex-col gap-5 pt-10">
        <h1 className="text-3xl font-bold">Learno for teachers and tutors</h1>
        <p className="text-lg text-slate-700">
          Set up a group, hand out codes, and see which Year 7 topics each pupil needs. Free, no pupil data collected.
        </p>
        {params.link === "expired" && (
          <p role="alert" className="rounded-xl bg-amber-50 p-3 text-amber-900">
            That sign-in link has expired or was already used. Ask for a new one below.
          </p>
        )}
        <LoginForm />
      </div>
    );
  }
  const groups = await listGroups(f.db);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Your groups</h1>
        <form action={signOutFacilitator} className="flex items-center gap-3 text-sm text-slate-600">
          <span>{f.email}</span>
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
              <Link href={`/facilitator/groups/${g.id}`} className={`${card} block hover:border-indigo-400`}>
                <span className="block text-xl font-semibold">{g.name}</span>
                <span className="text-slate-600">{g.pupils} pupils</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <section className={`${card} max-w-md`}>
        <h2 className="mb-3 text-xl font-semibold">New group</h2>
        <CreateGroupForm />
      </section>
    </>
  );
}
