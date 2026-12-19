import type { Metadata } from "next";
import Link from "next/link";
import { dashedCard, dashedInner, hero, page } from "@/components/ui";
import { Wordmark } from "@/components/wordmark";
import { CodeForm } from "./code-form";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: "Enter your code" };

export default function StartPage() {
  return (
    <main className={`${page} justify-center`}>
      <section className={`${hero} flex flex-col gap-4`}>
        <Wordmark light />
        <h1 className="text-4xl font-semibold">Hello!</h1>
        <p className="text-lg text-white/90">Type the code your teacher gave you.</p>
      </section>
      <div className={dashedCard}>
        <div className={dashedInner}>
          <CodeForm />
        </div>
      </div>
      <p className="text-center text-sm text-slate-600">
        {APP_NAME} never asks for your name. Your code keeps your practice private.{" "}
        <Link href="/" className="font-medium text-indigo-700 underline">
          Back
        </Link>
      </p>
    </main>
  );
}
