"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { explanationAction, hintAction, submitAnswerAction } from "@/app/actions/pupil";
import { primaryButton, secondaryButton } from "@/components/ui";
import type { ItemView, SessionView, SubmitResult } from "@/lib/pupil/service";

type Feedback = Extract<SubmitResult, { status: "recorded" }>["feedback"];
type Explanation = { html: string; stepsHtml: string[] } | "loading" | "failed" | null;

const Html = ({ html, className }: { html: string; className?: string }) => (
  // HTML built on the server by renderMathText: escaped text plus KaTeX MathML.
  <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
);

const noopSubscribe = () => () => {};

function ReadAloud({ text }: { text: string }) {
  const supported = useSyncExternalStore(
    noopSubscribe,
    () => "speechSynthesis" in window,
    () => false,
  );
  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = "en-GB";
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
      }}
      className="rounded-full border border-slate-300 px-3 py-1 text-sm text-slate-700"
      aria-label="Read the question aloud"
    >
      🔊 Read aloud
    </button>
  );
}

export function Player({ initial }: { initial: SessionView }) {
  const router = useRouter();
  const isPractice = initial.type === "practice";
  const [items, setItems] = useState<ItemView[]>(initial.items);
  const [answeredIds, setAnsweredIds] = useState<Set<string>>(
    () => new Set(initial.items.filter((i) => i.answered).map((i) => i.id)),
  );
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [hints, setHints] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [explanation, setExplanation] = useState<Explanation>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const shownAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const current = items.find((i) => !answeredIds.has(i.id)) ?? null;
  const answered = answeredIds.size;

  useEffect(() => {
    shownAt.current = Date.now();
    if (!feedback) inputRef.current?.focus();
  }, [current?.id, feedback]);

  useEffect(() => {
    if (done && !feedback) router.replace(`/session/${initial.id}/done`);
  }, [done, feedback, router, initial.id]);

  if (!current && !feedback) {
    return <p className="text-lg text-slate-500">All done. One moment…</p>;
  }

  function submit(skip: boolean) {
    if (!current) return;
    if (!skip && answer.trim() === "") {
      setMessage("Type an answer first.");
      return;
    }
    const item = current;
    startTransition(async () => {
      const res = await submitAnswerAction(item.id, answer, { skip, msTaken: Date.now() - shownAt.current });
      if (!res.ok) {
        setMessage(res.error);
        if (res.error === "Already answered.") router.refresh();
        return;
      }
      if (res.data.status === "unreadable") {
        setMessage(`We could not read that. ${item.answerHelp}.`);
        return;
      }
      const result = res.data;
      setMessage(null);
      if (result.newItems.length) setItems((prev) => [...prev, ...result.newItems]);
      setAnsweredIds((prev) => new Set(prev).add(item.id));
      if (result.done) setDone(true);
      if (result.feedback) {
        setFeedback(result.feedback);
        if (!result.feedback.correct) {
          setExplanation("loading");
          const ex = await explanationAction(item.id);
          setExplanation(ex.ok ? ex.data : "failed");
        }
      } else {
        setAnswer("");
        setHints([]);
      }
    });
  }

  function next() {
    setFeedback(null);
    setExplanation(null);
    setAnswer("");
    setHints([]);
    setMessage(null);
  }

  function hint() {
    if (!current) return;
    const item = current;
    startTransition(async () => {
      const res = await hintAction(item.id);
      if (res.ok) setHints((h) => [...h, res.data.html]);
      else setMessage(res.error);
    });
  }

  // The question on screen: the current one, or (while showing feedback) the one just answered.
  const shown = feedback ? items.filter((i) => answeredIds.has(i.id)).at(-1)! : current!;
  const progress = Math.round((100 * answered) / initial.total);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="mb-1 flex justify-between text-sm text-slate-600">
          <span>{shown.topicName}</span>
          <span>
            {Math.min(answered + (feedback ? 0 : 1), initial.total)} of {initial.total}
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-2 rounded-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <p className="text-2xl leading-relaxed">
          <Html html={shown.promptHtml} />
        </p>
        <div>
          <ReadAloud text={shown.speech} />
        </div>
      </section>

      {!feedback && current && (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit(false);
          }}
        >
          <label htmlFor="answer" className="sr-only">
            Your answer
          </label>
          <div className="flex items-center gap-2">
            {current.unit === "£" && <span className="text-2xl">£</span>}
            <input
              ref={inputRef}
              id="answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              maxLength={40}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="go"
              className="w-full rounded-2xl border-2 border-slate-300 px-4 py-4 text-2xl focus:border-indigo-600 focus:outline-none"
              aria-describedby="answer-help"
            />
            {current.unit && current.unit !== "£" && <span className="text-2xl">{current.unit}</span>}
          </div>
          <p id="answer-help" className="text-sm text-slate-500">
            {current.answerHelp}
          </p>
          {message && (
            <p role="alert" className="text-lg text-red-700">
              {message}
            </p>
          )}

          {hints.length > 0 && (
            <ol className="flex flex-col gap-2" aria-label="Hints">
              {hints.map((h, i) => (
                <li key={i} className="rounded-xl bg-sky-50 p-3 text-lg text-sky-900">
                  💡 <Html html={h} />
                </li>
              ))}
            </ol>
          )}

          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Checking…" : isPractice ? "Check" : "Next"}
          </button>
          {isPractice ? (
            hints.length < 2 && (
              <button type="button" onClick={hint} disabled={pending} className={secondaryButton}>
                {hints.length === 0 ? "I need a hint" : "Another hint"}
              </button>
            )
          ) : (
            <button type="button" onClick={() => submit(true)} disabled={pending} className={secondaryButton}>
              I don&apos;t know yet
            </button>
          )}
        </form>
      )}

      {feedback && (
        <section className="flex flex-col gap-4" aria-live="polite">
          {feedback.correct ? (
            <p className="rounded-2xl bg-emerald-50 p-4 text-2xl font-semibold text-emerald-800">✓ Correct!</p>
          ) : (
            <div className="rounded-2xl bg-amber-50 p-4 text-amber-950">
              <p className="text-xl font-semibold">Not quite. The answer is {feedback.correctAnswer}.</p>
              {feedback.note && <p className="mt-1">{feedback.note}</p>}
            </div>
          )}
          {!feedback.correct && (
            <div className="flex flex-col gap-2 rounded-2xl border border-slate-200 p-4">
              {explanation === "loading" && <p className="text-slate-500">Working out an explanation…</p>}
              {explanation && typeof explanation === "object" ? (
                <>
                  <p className="text-lg">
                    <Html html={explanation.html} />
                  </p>
                  <ol className="list-decimal space-y-1 pl-6 text-lg">
                    {explanation.stepsHtml.map((s, i) => (
                      <li key={i}>
                        <Html html={s} />
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                explanation !== "loading" && (
                  <ol className="list-decimal space-y-1 pl-6 text-lg">
                    {feedback.stepsHtml.map((s, i) => (
                      <li key={i}>
                        <Html html={s} />
                      </li>
                    ))}
                  </ol>
                )
              )}
            </div>
          )}
          <button type="button" onClick={next} className={primaryButton} autoFocus>
            {done ? "Finish" : "Next question"}
          </button>
        </section>
      )}
    </div>
  );
}
