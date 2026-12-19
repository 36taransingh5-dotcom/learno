import type { Metadata } from "next";
import Link from "next/link";
import { page } from "@/components/ui";
import { CodeForm } from "./code-form";

export const metadata: Metadata = { title: "Enter your code · Learno" };

export default function StartPage() {
  return (
    <main className={`${page} justify-center`}>
      <h1 className="text-3xl font-bold">Hello!</h1>
      <p className="text-lg text-slate-700">Type the code your teacher gave you.</p>
      <CodeForm />
      <p className="text-sm text-slate-500">
        Learno never asks for your name. Your code keeps your practice private.{" "}
        <Link href="/" className="underline">
          Back
        </Link>
      </p>
    </main>
  );
}
