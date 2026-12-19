import Link from "next/link";
import { DemoButtons, DemoStrip } from "@/components/demo-buttons";
import { FactsRow, HowItWorks, PhoneMockup, SafetyFlow, TeacherPreview, WhyItMatters } from "@/components/landing";
import { COACH_NAME, CoachOrb, TrustChip } from "@/components/coach";
import { ghostLightButton, hero, lightButton } from "@/components/ui";
import { Wordmark } from "@/components/wordmark";
import { APP_NAME } from "@/lib/brand";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 p-5 pb-10 lg:gap-24 lg:px-8 lg:pt-10">
      {/* Above the fold: the two main doors, then the demo, all visible without scrolling on a phone. */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        <div className="mx-auto flex w-full max-w-xl flex-col gap-4 lg:mx-0">
          <section className={`${hero} flex flex-col gap-4 sm:gap-5 sm:p-8`}>
            <div className="flex items-center justify-between gap-3">
              <Wordmark light />
              <div className="flex items-center gap-2">
                <span className="rounded-2xl rounded-br-sm bg-white/20 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/40 backdrop-blur-sm">
                  Hi, I&apos;m {COACH_NAME}!
                </span>
                <CoachOrb size={46} />
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <h1 className="text-[2.1rem] leading-tight font-semibold sm:text-5xl">Short maths practice on the topics you need most.</h1>
              <p className="text-base text-white/90 sm:text-lg">
                A 10-minute starting check, then Year 7 practice with {COACH_NAME}, an AI coach that explains your mistakes.
              </p>
            </div>
            <ul className="flex flex-wrap gap-1.5" aria-label={`How ${APP_NAME} uses AI`}>
              <li>
                <TrustChip kind="code" light />
              </li>
              <li>
                <TrustChip kind="ai" light />
              </li>
              <li>
                <TrustChip kind="private" light />
              </li>
            </ul>
            {/* Two doors by role, each saying what happens next. */}
            <nav className="flex flex-col gap-3" aria-label="Choose who you are">
              <Link href="/start" className={`${lightButton} group flex items-center gap-3 !px-4 !py-2.5 text-left sm:!px-5`}>
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-indigo-50 text-xl">
                  🎒
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-lg leading-snug font-semibold">I&apos;m a pupil</span>
                  <span className="text-sm font-normal text-slate-600">Enter your teacher&apos;s code</span>
                </span>
                <span aria-hidden className="hidden text-2xl text-indigo-500 transition-transform group-hover:translate-x-0.5 sm:inline">
                  →
                </span>
              </Link>
              <Link href="/facilitator" className={`${ghostLightButton} group flex items-center gap-3 !px-4 !py-2.5 text-left sm:!px-5`}>
                <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20 text-xl">
                  🧑‍🏫
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-lg leading-snug font-semibold">I&apos;m a teacher or tutor</span>
                  <span className="text-sm font-normal text-white/85">Set up a group in 2 minutes</span>
                </span>
                <span aria-hidden className="hidden text-2xl text-white/80 transition-transform group-hover:translate-x-0.5 sm:inline">
                  →
                </span>
              </Link>
            </nav>
          </section>

          <DemoStrip text="No sign-up. Made-up data, deleted after 24 hours." />
        </div>

        <PhoneMockup />
      </div>

      <WhyItMatters />
      <HowItWorks />
      <SafetyFlow />
      <TeacherPreview />
      <FactsRow />

      <section className={`${hero} flex flex-col items-center gap-5 text-center sm:p-10`} aria-labelledby="cta-heading">
        <CoachOrb size={64} mood="happy" />
        <h2 id="cta-heading" className="text-3xl font-semibold sm:text-4xl">
          See it for yourself
        </h2>
        <p className="max-w-lg text-lg text-white/90">Try {APP_NAME} as a pupil or a teacher in one click. Everything in the demo is made up.</p>
        <div className="w-full max-w-md">
          <DemoButtons />
        </div>
      </section>

      <p className="text-center text-sm text-slate-600">AI explains, code marks. No names, no adverts, no tracking.</p>
    </main>
  );
}
