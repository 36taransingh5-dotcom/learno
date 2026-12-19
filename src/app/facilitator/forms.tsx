"use client";

import { useActionState } from "react";
import {
  addPupilsAction,
  createGroupAction,
  deleteGroupAction,
  sendMagicLink,
  type FormState,
} from "@/app/actions/facilitator";
import { primaryButton, secondaryButton } from "@/components/ui";

const input = "w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 text-lg focus:border-indigo-600 focus:outline-none";
const initial: FormState = { error: null };

function ErrorText({ state }: { state: FormState }) {
  return state.error ? (
    <p role="alert" className="text-red-700">
      {state.error}
    </p>
  ) : null;
}

export function LoginForm() {
  const [state, action, pending] = useActionState(sendMagicLink, initial);
  if (state.sent) {
    return (
      <p role="status" className="rounded-xl bg-emerald-50 p-4 text-lg text-emerald-900">
        Check your email for a sign-in link. You can close this tab.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="email" className="font-medium">
        Your work email
      </label>
      <input id="email" name="email" type="email" required autoComplete="email" className={input} />
      <ErrorText state={state} />
      <button disabled={pending} className={primaryButton}>
        {pending ? "Sending…" : "Email me a sign-in link"}
      </button>
    </form>
  );
}

export function CreateGroupForm() {
  const [state, action, pending] = useActionState(createGroupAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor="name" className="font-medium">
        Group name
      </label>
      <input id="name" name="name" required maxLength={80} placeholder="Year 7 Tuesday club" className={input} />
      <label htmlFor="pupils" className="font-medium">
        Number of pupils
      </label>
      <input id="pupils" name="pupils" type="number" min={1} max={60} defaultValue={15} required className={input} />
      <p className="text-sm text-slate-500">
        Each pupil gets a code and a label like “Pupil 7”. Do not add names: keep your own list on paper.
      </p>
      <ErrorText state={state} />
      <button disabled={pending} className={primaryButton}>
        {pending ? "Creating…" : "Create group and codes"}
      </button>
    </form>
  );
}

export function AddPupilsForm({ groupId }: { groupId: string }) {
  const [state, action, pending] = useActionState(addPupilsAction, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="groupId" value={groupId} />
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium">Add pupils</span>
        <input name="count" type="number" min={1} max={60} defaultValue={1} className={`${input} w-28`} />
      </label>
      <button disabled={pending} className="rounded-full border border-slate-200 bg-white px-5 py-3 font-semibold shadow-sm hover:bg-slate-50">
        {pending ? "Adding…" : "Add codes"}
      </button>
      <ErrorText state={state} />
    </form>
  );
}

export function DeleteGroupForm({ groupId, name }: { groupId: string; name: string }) {
  const [state, action, pending] = useActionState(deleteGroupAction, initial);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="groupId" value={groupId} />
      <p className="text-slate-700">
        Deleting removes every pupil code, answer and result in this group, for good. To confirm, type{" "}
        <strong>{name}</strong>.
      </p>
      <input name="confirm" autoComplete="off" className={input} aria-label="Group name to confirm" />
      <ErrorText state={state} />
      <button disabled={pending} className={`${secondaryButton} border-red-300 text-red-700`}>
        {pending ? "Deleting…" : "Delete group and all its data"}
      </button>
    </form>
  );
}
