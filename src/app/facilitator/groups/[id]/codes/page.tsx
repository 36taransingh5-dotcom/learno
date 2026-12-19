import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatCode } from "@/lib/codes";
import { FacilitatorError, groupCodes, requireFacilitator } from "@/lib/facilitator/service";
import { PrintButton } from "./print-button";
import { APP_ADDRESS, APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Codes" };

export default function CodesPage(props: PageProps<"/facilitator/groups/[id]/codes">) {
  return (
    <main className="mx-auto w-full max-w-4xl p-5 print:p-0">
      <Suspense fallback={<p className="text-slate-500">Loading…</p>}>
        <Content params={props.params} />
      </Suspense>
    </main>
  );
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await requireFacilitator();
  let data;
  try {
    data = await groupCodes(f.db, id);
  } catch (error) {
    if (error instanceof FacilitatorError) redirect("/facilitator");
    throw error;
  }
  return (
    <>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/facilitator/groups/${id}`} className="text-indigo-700 underline">
          ← Back to group
        </Link>
        <PrintButton />
      </div>
      <p className="mb-4 text-sm text-slate-600 print:hidden">
        Cut along the lines and give each pupil their slip. Write names on your own copy only, never in {APP_NAME}.
      </p>
      <ul className="grid grid-cols-2 gap-0 sm:grid-cols-3 print:grid-cols-3">
        {data.codes.map((c) => (
          <li key={c.code} className="break-inside-avoid border border-dashed border-slate-400 p-4">
            <p className="text-sm text-slate-600">
              {data.groupName} · {c.label}
            </p>
            <p className="my-2 font-mono text-3xl font-bold tracking-widest">{formatCode(c.code)}</p>
            <p className="text-xs text-slate-600">Go to</p>
            <p className="font-mono text-sm font-semibold text-slate-900">{APP_ADDRESS}</p>
            <p className="text-xs text-slate-600">tap “I’m a pupil”, then type this code.</p>
          </li>
        ))}
      </ul>
    </>
  );
}
