import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl font-bold">Learno</h1>
      <p className="text-lg text-slate-700">Short maths practice on the topics you need most.</p>
      <div className="flex flex-col gap-3">
        <Link
          href="/start"
          className="rounded-2xl bg-indigo-600 px-6 py-4 text-center text-xl font-semibold text-white"
        >
          I have a code
        </Link>
        <Link
          href="/facilitator"
          className="rounded-2xl border border-slate-300 px-6 py-4 text-center text-lg font-medium"
        >
          I&apos;m a teacher or tutor
        </Link>
      </div>
      <p className="text-sm text-slate-500">
        A 10-minute starting check, then 8-question practice sessions on Year 7 maths. No names, no adverts, no tracking.
      </p>
    </main>
  );
}
