"use client";

import { useActionState } from "react";
import { enterCode, type CodeState } from "@/app/actions/pupil";
import { primaryButton } from "@/components/ui";

export function CodeForm() {
  const [state, action, pending] = useActionState<CodeState, FormData>(enterCode, { error: null });
  return (
    <form action={action} className="flex flex-col gap-4">
      <label htmlFor="code" className="text-center text-lg font-semibold">
        Your code
      </label>
      <input
        id="code"
        name="code"
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        maxLength={9}
        placeholder="ACD 347"
        className="rounded-full border-2 border-slate-300 bg-white px-4 py-4 text-center font-mono text-3xl tracking-widest uppercase focus:border-indigo-600 focus:outline-none"
        aria-describedby={state.error ? "code-error" : undefined}
      />
      {state.error && (
        <p id="code-error" role="alert" className="text-lg text-red-700">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Checking…" : "Go"}
      </button>
    </form>
  );
}
