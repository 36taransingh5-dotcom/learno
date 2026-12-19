import type { ReactNode } from "react";
import { COACH_NAME, CoachOrb, TrustChip } from "@/components/coach";
import { APP_NAME } from "@/lib/brand";

/**
 * Visual sections for the landing page. Pure HTML/CSS (no images) to keep the page light.
 * Every claim here must stay true to the product and docs/PRD.md; every sample maths fact must be right.
 */

/** A stacked fraction for sample screens (real questions use renderMathText). */
export function Frac({ n, d }: { n: number; d: number }) {
  return (
    <span className="mx-0.5 inline-flex flex-col items-center align-middle leading-none" aria-label={`${n} over ${d}`}>
      <span className="px-0.5">{n}</span>
      <span className="w-full border-t-2 border-current px-0.5 pt-px">{d}</span>
    </span>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">{children}</p>;
}

export function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="text-3xl leading-tight font-semibold sm:text-4xl">{title}</h2>
      {text && <p className="text-lg text-slate-600">{text}</p>}
    </div>
  );
}

/** Phone frame showing a practice screen: a common fraction mistake, marked by code, explained by the coach. */
export function PhoneMockup() {
  return (
    <figure className="mx-auto w-full max-w-[22rem]">
      <div className="relative rounded-[2.8rem] bg-slate-900 p-2.5 shadow-[0_40px_80px_-30px_rgb(59_42_77/0.65)]">
        <div className="absolute top-4 left-1/2 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-900" aria-hidden />
        <div className="flex flex-col gap-3 overflow-hidden rounded-[2.3rem] bg-gradient-to-b from-[#f4ecf1] to-[#ece4f2] px-4 pt-10 pb-5">
          <div className="flex justify-between text-xs text-slate-600">
            <span>Fractions</span>
            <span>3 of 8</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-white">
            <div className="h-full w-[35%] rounded-full bg-gradient-to-r from-indigo-400 to-rose-400" />
          </div>
          <div className="rounded-2xl bg-white p-4 text-lg shadow-card">
            Work out <Frac n={3} d={4} /> + <Frac n={1} d={8} />
          </div>
          <div className="flex items-center justify-between rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-lg text-slate-500">
            <span>
              <Frac n={4} d={12} />
            </span>
            <span className="text-xs">your answer</span>
          </div>
          <div className="flex flex-col items-start gap-1.5 rounded-2xl bg-amber-50 p-3 text-amber-950">
            <p className="font-semibold">
              Not quite. The answer is <Frac n={7} d={8} />.
            </p>
            <TrustChip kind="code" />
          </div>
          <div className="flex items-start gap-2">
            <CoachOrb size={30} className="mt-1 shrink-0" />
            <div className="rounded-2xl rounded-tl-md bg-white p-3 text-sm text-slate-800 shadow-card ring-1 ring-indigo-100">
              <p className="mb-1 text-[0.65rem] font-semibold tracking-wide text-indigo-600 uppercase">{COACH_NAME} · AI explanation</p>
              <p>With fractions you can&apos;t just add the tops and the bottoms.</p>
              <ol className="mt-1 list-decimal space-y-1 pl-4">
                <li>
                  Make the bottoms the same:{" "}
                  <span className="whitespace-nowrap">
                    <Frac n={3} d={4} /> = <Frac n={6} d={8} />
                  </span>
                </li>
                <li>
                  Add the tops:{" "}
                  <span className="whitespace-nowrap">
                    <Frac n={6} d={8} /> + <Frac n={1} d={8} /> = <Frac n={7} d={8} />
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-sm text-slate-500">Example practice screen</figcaption>
    </figure>
  );
}

/** The problem, from the PRD's cited sources. */
export function WhyItMatters() {
  const stats = [
    {
      big: "19 months",
      text: "how far behind their peers disadvantaged pupils in England were at GCSE in 2025",
      source: "Education Policy Institute",
      href: "https://www.savemyexams.com/learning-hub/insights/inequality-in-education-uk-statistics/",
    },
    {
      big: "44%",
      text: "of that gap is already there by age 11, when pupils start secondary school",
      source: "Education Endowment Foundation",
      href: "https://educationendowmentfoundation.org.uk/news/disadvantage-gap-locked-in-new-research-shows",
    },
    {
      big: "29%",
      text: "of 11 to 16 year olds have had private tutoring. The families who need it most can't pay for it",
      source: "Sutton Trust, via Action Tutoring",
      href: "https://actiontutoring.org.uk/tag/attainment-gap/",
    },
  ];
  return (
    <section className="flex flex-col gap-8" aria-labelledby="why-heading">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
        <Eyebrow>Why it matters</Eyebrow>
        <h2 id="why-heading" className="text-3xl leading-tight font-semibold sm:text-4xl">
          The maths gap opens before Year 7
        </h2>
        <p className="text-lg text-slate-600">
          {APP_NAME} gives every pupil the kind of focused help a tutor would, for free, starting in the first year of secondary.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {stats.map((s) => (
          <div key={s.big} className="flex flex-col gap-2 rounded-[1.75rem] bg-white p-6 shadow-card">
            <p className="bg-gradient-to-r from-indigo-600 to-rose-500 bg-clip-text text-5xl font-semibold tracking-tight text-transparent">
              {s.big}
            </p>
            <p className="text-lg text-slate-700">{s.text}</p>
            <a href={s.href} className="mt-auto text-sm text-slate-500 underline underline-offset-2" rel="noopener noreferrer" target="_blank">
              Source: {s.source}
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

const SAMPLE_MAP: ["red" | "amber" | "green", string][] = [
  ["green", "Place value"],
  ["amber", "Negatives"],
  ["green", "Order of ops"],
  ["red", "Fractions"],
  ["amber", "Decimals"],
  ["red", "Percentages"],
  ["amber", "Ratio"],
  ["green", "Algebra"],
  ["red", "Equations"],
  ["green", "Area"],
  ["amber", "Angles"],
  ["green", "Averages"],
];
const BAND_CELL = { red: "bg-rose-200", amber: "bg-amber-200", green: "bg-emerald-200" };

function StepCard({ n, title, text, children }: { n: number; title: string; text: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-4 rounded-[1.75rem] bg-white p-5 shadow-card">
      <div className="flex min-h-28 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-rose-50 p-4">{children}</div>
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-indigo-600 text-sm font-semibold text-white">{n}</span>
        <div>
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="text-slate-600">{text}</p>
        </div>
      </div>
    </li>
  );
}

/** Pupil journey: check, gap map, practice, final check. */
export function HowItWorks() {
  return (
    <section className="flex flex-col gap-8" aria-labelledby="how-heading">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
        <Eyebrow>How it works</Eyebrow>
        <h2 id="how-heading" className="text-3xl leading-tight font-semibold sm:text-4xl">
          From a code to a plan in 10 minutes
        </h2>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StepCard n={1} title="Starting check" text="20 questions, about 10 minutes. The last 8 adapt to how the first 12 went.">
          <div className="grid grid-cols-10 gap-1.5" aria-hidden>
            {Array.from({ length: 20 }, (_, i) => (
              <span key={i} className={`size-3.5 rounded-full ${i < 12 ? "bg-indigo-500" : i < 15 ? "bg-rose-400" : "bg-white ring-1 ring-slate-300"}`} />
            ))}
          </div>
        </StepCard>
        <StepCard n={2} title="Gap map" text="Each of the 12 Year 7 topics is marked to keep going, growing or secure.">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden>
            {SAMPLE_MAP.map(([band, name]) => (
              <span key={name} className={`h-5 w-9 rounded-md ${BAND_CELL[band]}`} />
            ))}
          </div>
        </StepCard>
        <StepCard
          n={3}
          title={`Practice with ${COACH_NAME}`}
          text={`8 questions a session: 6 on the weakest topics, 2 to review. ${COACH_NAME} helps when stuck.`}
        >
          <div className="flex items-center gap-2" aria-hidden>
            <CoachOrb size={44} />
            <span className="rounded-2xl rounded-tl-md bg-white px-3 py-2 text-sm text-slate-700 shadow-sm">Try the top number first…</span>
          </div>
        </StepCard>
        <StepCard n={4} title="Final check" text="About 3 weeks later, a matching set of 20 questions shows the gain on each pupil's weakest topics.">
          <div className="flex items-end gap-4" aria-hidden>
            {[
              ["h-8", "h-16"],
              ["h-10", "h-14"],
              ["h-6", "h-12"],
            ].map(([before, after], i) => (
              <div key={i} className="flex items-end gap-1">
                <span className={`w-4 rounded-t-md bg-slate-300 ${before}`} />
                <span className={`w-4 rounded-t-md bg-gradient-to-t from-indigo-500 to-rose-400 ${after}`} />
              </div>
            ))}
          </div>
        </StepCard>
      </ol>
    </section>
  );
}

function FlowNode({ who, title, text, tone }: { who: string; title: string; text: string; tone: "pupil" | "code" | "ai" }) {
  const styles = {
    pupil: "bg-white",
    code: "bg-white ring-2 ring-indigo-200",
    ai: "brand-hero text-white",
  }[tone];
  return (
    <li className={`flex flex-1 flex-col gap-2 rounded-[1.5rem] p-4 shadow-card ${styles}`}>
      <div className="flex items-center gap-2">
        {tone === "ai" ? (
          <CoachOrb size={28} />
        ) : (
          <span
            className={`grid size-7 place-items-center rounded-full text-sm font-semibold ${tone === "code" ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"}`}
            aria-hidden
          >
            {tone === "code" ? "{ }" : "🙂"}
          </span>
        )}
        <span className={`text-xs font-semibold tracking-wide uppercase ${tone === "ai" ? "text-white/80" : "text-indigo-600"}`}>{who}</span>
      </div>
      <p className="font-semibold">{title}</p>
      <p className={`text-sm ${tone === "ai" ? "text-white/90" : "text-slate-600"}`}>{text}</p>
    </li>
  );
}

/** "AI explains, code decides": the safety design as a flow. */
export function SafetyFlow() {
  const arrow = (
    <li aria-hidden className="grid place-items-center text-2xl text-indigo-400 lg:px-1">
      <span className="lg:hidden">↓</span>
      <span className="hidden lg:inline">→</span>
    </li>
  );
  return (
    <section className="flex flex-col gap-8" aria-labelledby="safety-heading">
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
        <Eyebrow>Safe by design</Eyebrow>
        <h2 id="safety-heading" className="text-3xl leading-tight font-semibold sm:text-4xl">
          AI explains. Code decides.
        </h2>
        <p className="text-lg text-slate-600">
          A child is never marked wrong by an AI mistake. {COACH_NAME} only ever explains an answer the code has already worked out.
        </p>
      </div>
      <ol className="flex flex-col gap-2 lg:flex-row lg:items-stretch">
        <FlowNode tone="pupil" who="Pupil" title="Types an answer" text="Numbers and short answers only. Pupils never chat with the AI." />
        {arrow}
        <FlowNode tone="code" who="Code" title="Marks it" text="Exact checking of numbers, fractions, ratios and algebra. The AI never marks." />
        {arrow}
        <FlowNode tone="ai" who={`${COACH_NAME} · AI`} title="Explains it" text="Given the question, the correct answer and what was typed. Never a name." />
        {arrow}
        <FlowNode
          tone="code"
          who="Code"
          title="Checks the reply"
          text="It must agree with the right answer, and hints can't give it away. If not, a stored, reviewed explanation is used."
        />
      </ol>
    </section>
  );
}

/** Facilitator view preview with a made-up class. */
export function TeacherPreview() {
  const topics = [
    ["Fractions", "Frac"],
    ["Decimals", "Dec"],
    ["Percent", "%"],
    ["Ratio", "Ratio"],
    ["Equations", "Eqn"],
    ["Angles", "Ang"],
  ];
  const rows: ("red" | "amber" | "green")[][] = [
    ["red", "amber", "red", "amber", "green", "green"],
    ["amber", "green", "amber", "green", "amber", "green"],
    ["red", "red", "red", "amber", "red", "amber"],
    ["green", "green", "amber", "green", "green", "green"],
    ["amber", "amber", "red", "red", "amber", "green"],
  ];
  return (
    <section className="grid items-center gap-8 lg:grid-cols-2 [&>*]:min-w-0" aria-labelledby="teacher-heading">
      <div className="flex flex-col gap-3 text-center lg:text-left">
        <Eyebrow>For teachers and tutors</Eyebrow>
        <h2 id="teacher-heading" className="text-3xl leading-tight font-semibold sm:text-4xl">
          See the whole class&apos;s gaps at a glance
        </h2>
        <p className="text-lg text-slate-600">
          Make a group and print a sheet of pupil codes in under 2 minutes. No pupil accounts, no emails, no names: just
          &ldquo;Pupil 1&rdquo;, &ldquo;Pupil 2&rdquo;. Then watch the grid fill in and compare starting and final checks.
        </p>
      </div>
      <figure className="rounded-[1.75rem] bg-white p-4 shadow-card sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-semibold">Class 7B</p>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">Sample data</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full table-fixed border-separate border-spacing-1 text-sm">
            <thead>
              <tr>
                <th className="w-[4.25rem] text-left font-normal text-slate-500 sm:w-20">
                  <span className="sr-only">Pupil</span>
                </th>
                {topics.map(([full, short]) => (
                  <th key={full} className="px-0.5 text-xs font-medium text-slate-500">
                    <abbr title={full} className="no-underline sm:hidden">
                      {short}
                    </abbr>
                    <span className="hidden sm:inline">{full}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i}>
                  <th className="pr-1 text-left font-medium whitespace-nowrap text-slate-700 sm:pr-2">Pupil {i + 1}</th>
                  {row.map((band, j) => (
                    <td key={j} className={`h-8 rounded-lg ${BAND_CELL[band]}`}>
                      <span className="sr-only">{band === "red" ? "Needs work" : band === "amber" ? "Getting there" : "Secure"}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <figcaption className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-rose-200" /> Needs work
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-amber-200" /> Getting there
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded bg-emerald-200" /> Secure
          </span>
        </figcaption>
      </figure>
    </section>
  );
}

/** Product facts, all true of the current build. */
export function FactsRow() {
  const facts = [
    ["£0", "free for every pupil"],
    ["10 min", "starting check"],
    ["12", "Year 7 topics"],
    ["36", "question types"],
    ["0", "names collected"],
    ["<200 KB", "pages, for any phone"],
  ];
  return (
    <section aria-label={`${APP_NAME} in numbers`} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {facts.map(([big, small]) => (
        <div key={small} className="flex flex-col items-center gap-1 rounded-[1.5rem] bg-white/70 p-4 text-center ring-1 ring-white backdrop-blur-sm">
          <p className="text-3xl font-semibold tracking-tight text-slate-900">{big}</p>
          <p className="text-sm text-slate-600">{small}</p>
        </div>
      ))}
    </section>
  );
}
