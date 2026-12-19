/** Shared Tailwind class strings. Big tap targets for phones (PRD: mobile first). Brand notes: globals.css. */
export const primaryButton =
  "block w-full rounded-full bg-indigo-600 px-6 py-4 text-center text-xl font-semibold text-white shadow-[0_10px_24px_-10px_rgb(95_91_196/0.8)] hover:bg-indigo-700 active:bg-indigo-700 disabled:opacity-50";
export const secondaryButton =
  "block w-full rounded-full border border-slate-200 bg-white px-6 py-3.5 text-center text-lg font-semibold text-slate-900 shadow-sm hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50";
/** For use on the gradient hero: white pill, dark text. */
export const lightButton =
  "block w-full rounded-full bg-white px-6 py-4 text-center text-xl font-semibold text-slate-900 shadow-[0_10px_24px_-12px_rgb(26_24_35/0.6)] hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60";
/** Second choice on the gradient hero: outlined glass pill. */
export const ghostLightButton =
  "block w-full rounded-full border border-white/70 bg-white/10 px-6 py-3.5 text-center text-lg font-semibold text-white backdrop-blur-sm hover:bg-white/20 active:bg-white/25";
export const card = "rounded-[1.75rem] bg-white p-5 shadow-card";
/** White card with the dashed inner frame (the "drop zone" look). Put content in `dashedInner`. */
export const dashedCard = "rounded-[1.75rem] bg-white p-2 shadow-card";
export const dashedInner = "rounded-[1.4rem] border-2 border-dashed border-slate-300 p-5";
/** Gradient hero panel with white text. */
export const hero = "brand-hero rounded-[2rem] p-6 shadow-card";
export const page = "mx-auto flex w-full max-w-md flex-1 flex-col gap-5 p-5";
export const input =
  "w-full rounded-2xl border-2 border-slate-300 bg-white px-4 py-3 text-lg focus:border-indigo-600 focus:outline-none";
