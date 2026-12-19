/**
 * End-to-end check of the whole MVP against a running app and the local Supabase stack.
 *
 *   npx supabase start && npx supabase db reset
 *   npm run build && npm start          # in another terminal, with .env.local pointing at local Supabase
 *   npm run e2e
 *
 * Facilitator signs in by magic link (read from the local Mailpit inbox), creates a group, a pupil
 * on a phone-sized screen does the starting check, a practice session with hints and an explanation,
 * and the final check; the facilitator sees the grid, results and CSV; a second facilitator sees nothing.
 */
import { readFileSync } from "node:fs";
import { chromium, devices, type Browser, type Locator, type Page, type Response } from "playwright";
import { createClient } from "@supabase/supabase-js";
import { formatAnswer } from "../src/lib/checker/answer";
import { rebuildQuestion } from "../src/lib/questions";
import type { Params } from "../src/lib/questions/types";

for (const line of (() => { try { return readFileSync(".env.local", "utf8"); } catch { return ""; } })().split("\n")) {
  const m = /^([A-Z_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const MAILPIT = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
const SHOTS = process.env.SCREENSHOTS ?? "docs/screenshots";
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false },
});

let failures = 0;
const openPages: Page[] = [];
function check(ok: unknown, what: string) {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${what}`);
  if (!ok) failures++;
}

/** Waits briefly for content that streams in, instead of checking once. */
const visible = (l: Locator) => l.first().waitFor({ timeout: 8000 }).then(() => true, () => false);

async function magicLink(email: string): Promise<string> {
  for (let i = 0; i < 40; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const list = (await res.json()) as { messages: { ID: string }[] };
    if (list.messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${list.messages[0].ID}`)).json()) as { HTML: string; Text: string };
      const href = /href="([^"]+verify[^"]+)"/.exec(msg.HTML)?.[1] ?? /(http\S+verify\S+)/.exec(msg.Text)?.[1];
      if (href) return href.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No magic link email for ${email}`);
}

async function signIn(browser: Browser, email: string): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/facilitator`);
  await page.getByLabel("Your work email").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await page.getByText("Check your email").waitFor();
  await page.goto(await magicLink(email));
  await page.getByRole("heading", { name: "Your groups" }).waitFor();
  return page;
}

/** The correct answer for the question on screen, worked out from the stored params (test only). */
async function correctAnswerFor(page: Page): Promise<string> {
  const sessionId = /\/session\/([0-9a-f-]{36})/.exec(page.url())![1];
  const position = Number(/(\d+) of \d+/.exec(await page.getByText(/^\d+ of \d+$/).innerText())![1]);
  const { data: item } = await admin
    .from("session_items")
    .select("params, templates(generator_key)")
    .eq("session_id", sessionId)
    .eq("position", position)
    .single();
  const key = (item as unknown as { templates: { generator_key: string } }).templates.generator_key;
  return formatAnswer(rebuildQuestion(key, item!.params as Params).answer);
}

async function counter(page: Page) {
  return page.getByText(/^\d+ of \d+$/).innerText();
}

async function waitForNextQuestion(page: Page, before: string) {
  await page.waitForFunction(
    (prev) => location.pathname.endsWith("/done") || ![...document.querySelectorAll("span")].some((s) => s.textContent === prev),
    before,
    { timeout: 15000 },
  );
}

/** Answers a check (no feedback): correct when `right(i)` says so, otherwise "I don't know yet". */
async function doCheck(page: Page, right: (i: number) => boolean) {
  let i = 0;
  while (!page.url().endsWith("/done")) {
    await page.getByText(/^\d+ of \d+$/).or(page.getByRole("heading", { name: "Well done!" })).first().waitFor();
    if (page.url().endsWith("/done")) break;
    const before = await counter(page);
    if (right(i)) {
      await page.getByLabel("Your answer").fill(await correctAnswerFor(page));
      await page.getByRole("button", { name: "Next" }).click();
    } else {
      await page.getByRole("button", { name: "I don't know yet" }).click();
    }
    await waitForNextQuestion(page, before);
    i++;
  }
  await page.getByRole("heading", { name: "Well done!" }).waitFor();
  return i;
}

function weigh(page: Page) {
  const responses: Response[] = [];
  page.on("response", (r) => responses.push(r));
  return async () => {
    let total = 0;
    for (const r of responses) {
      try {
        const s = await r.request().sizes();
        total += s.responseBodySize + s.responseHeadersSize;
      } catch {}
    }
    responses.length = 0;
    return total;
  };
}

async function main() {
  const browser = await chromium.launch();
  const stamp = Date.now();

  console.log("Facilitator: sign in and create a group");
  const fac = await signIn(browser, `e2e-a-${stamp}@example.org`);
  await fac.getByLabel("Group name").fill(`E2E group ${stamp}`);
  await fac.getByLabel("Number of pupils").fill("3");
  await fac.getByRole("button", { name: "Create group and codes" }).click();
  await fac.waitForURL(/\/facilitator\/groups\/[0-9a-f-]{36}$/, { waitUntil: "commit" });
  const groupUrl = fac.url();
  await fac.locator("tbody th span.font-mono").first().waitFor();
  const codes = (await fac.locator("tbody th span.font-mono").allInnerTexts()).map((c) => c.replace(/\s/g, ""));
  check(codes.length === 3 && codes.every((c) => /^[ACDEFGHJKMNPQRTWXY3479]{6}$/.test(c)), "3 pupil codes created");
  check((await fac.locator("tbody th").allInnerTexts()).every((t) => /^Pupil \d/.test(t)), "pupils are labelled Pupil N");
  await fac.goto(`${groupUrl}/codes`);
  await fac.locator("li").first().waitFor();
  check((await fac.locator("li").count()) === 3, "printable codes sheet lists 3 slips");

  console.log("Pupil (phone): sign in with a code");
  const pctx = await browser.newContext({ ...devices["iPhone 13"] });
  const pupil = await pctx.newPage();
  openPages.push(pupil);
  const weight = weigh(pupil);
  await pupil.goto(`${BASE}/start`);
  await pupil.getByLabel("Your code").fill("AAAAAA");
  await pupil.getByRole("button", { name: "Go" }).click();
  await pupil.getByText("We could not find that code").waitFor();
  check(true, "a wrong code is refused");
  await pupil.getByLabel("Your code").fill(`${codes[0].slice(0, 3).toLowerCase()} ${codes[0].slice(3)}`);
  await pupil.getByRole("button", { name: "Go" }).click();
  await pupil.waitForURL(/\/home$/, { waitUntil: "commit" });
  check(await visible(pupil.getByRole("heading", { name: "Hi, Pupil 1" })), "pupil home greets Pupil 1");
  await pupil.screenshot({ path: `${SHOTS}/pupil-home.png` });
  await weight();

  console.log("Pupil: starting check (20 questions, no feedback)");
  await pupil.getByRole("button", { name: "Start" }).click();
  await pupil.waitForURL(/\/session\//, { waitUntil: "commit" });
  await pupil.getByLabel("Your answer").waitFor();
  // Page weight (FR11): a cold load of the question page in a fresh browser with an empty cache.
  const cold = await browser.newContext({ ...devices["iPhone 13"], storageState: await pctx.storageState() });
  const coldPage = await cold.newPage();
  const coldWeight = weigh(coldPage);
  await coldPage.goto(pupil.url());
  await coldPage.getByLabel("Your answer").waitFor();
  await coldPage.waitForLoadState("networkidle");
  const sessionBytes = await coldWeight();
  await cold.close();
  check(sessionBytes < 200 * 1024, `question page weighs ${(sessionBytes / 1024).toFixed(0)} KB (target < 200 KB)`);
  check((await pupil.locator("script[src*='katex'], link[href*='katex']").count()) === 0, "no KaTeX script or stylesheet shipped");
  await pupil.screenshot({ path: `${SHOTS}/pupil-question.png` });
  check((await pupil.getByRole("button", { name: /hint/i }).count()) === 0, "no hints in the check");
  const answered = await doCheck(pupil, (i) => i % 3 === 0);
  check(answered === 20, `starting check had 20 questions (got ${answered})`);

  console.log("Pupil: practice with hints and an explanation");
  await pupil.getByRole("link", { name: "Back to home" }).click();
  await pupil.getByRole("button", { name: "Practise now" }).click();
  await pupil.waitForURL(/\/session\//, { waitUntil: "commit" });
  await pupil.getByRole("button", { name: "I need a hint" }).click();
  await pupil.getByRole("list", { name: "Hints" }).locator("li").first().waitFor();
  await pupil.getByRole("button", { name: "Another hint" }).click();
  await pupil.getByRole("list", { name: "Hints" }).locator("li").nth(1).waitFor();
  check((await pupil.getByRole("button", { name: /hint/i }).count()) === 0, "at most 2 hints");
  const right = await correctAnswerFor(pupil);
  for (const wrong of ["999999", "99:1", "99%"]) {
    if (wrong === right) continue;
    await pupil.getByLabel("Your answer").fill(wrong);
    await pupil.getByRole("button", { name: "Check" }).click();
    const result = await pupil.getByText(/^Not quite\./).or(pupil.getByText(/We could not read that/)).first();
    await result.waitFor();
    if (await pupil.getByText(/^Not quite\./).isVisible()) break;
  }
  check(await visible(pupil.getByText(`The answer is ${right}.`)), "wrong answer shows the correct answer");
  await pupil.locator("ol.list-decimal li").first().waitFor();
  check((await pupil.locator("ol.list-decimal li").count()) >= 1, "a worked explanation is shown");
  await pupil.screenshot({ path: `${SHOTS}/pupil-explanation.png` });
  await pupil.getByRole("button", { name: "Next question" }).click();
  for (let i = 1; i < 8; i++) {
    await pupil.getByLabel("Your answer").fill(await correctAnswerFor(pupil));
    await pupil.getByRole("button", { name: "Check" }).click();
    await pupil.getByText("✓ Correct!").waitFor();
    await pupil.getByRole("button", { name: i === 7 ? "Finish" : "Next question" }).click();
  }
  await pupil.getByRole("heading", { name: "Well done!" }).waitFor();
  check(await visible(pupil.getByText(/You got 7 out of 8 right/)), "practice summary: 7 out of 8");
  await pupil.getByRole("link", { name: "Back to home" }).click();
  check(await visible(pupil.getByText("🔥 1 day")), "streak shows 1 day");

  console.log("Facilitator: grid, focus topic, open the final check");
  await fac.goto(groupUrl);
  await fac.locator("tbody tr").first().waitFor();
  const row = fac.locator("tbody tr").first();
  check((await row.locator("td").filter({ hasText: /^[RAG]$/ }).count()) === 12, "Pupil 1 has a band on all 12 topics");
  check((await row.locator("td").last().innerText()) === "1", "Pupil 1 did 1 practice session this week");
  await fac.screenshot({ path: `${SHOTS}/facilitator-group.png`, fullPage: true });
  await fac.getByLabel("Focus topic").selectOption({ label: "Ratio" });
  await fac.getByRole("button", { name: "Save" }).click();
  await fac.getByRole("button", { name: "Open the final check" }).click();
  await fac.getByText("Open: pupils see it on their home screen.").waitFor();

  console.log("Pupil: practice includes the focus topic; final check");
  await pupil.reload();
  await pupil.getByRole("button", { name: "Practise now" }).click();
  await pupil.waitForURL(/\/session\//, { waitUntil: "commit" });
  const practiceId = /\/session\/([0-9a-f-]{36})/.exec(pupil.url())![1];
  const { data: items } = await admin.from("session_items").select("topic_id").eq("session_id", practiceId);
  check((items ?? []).filter((i) => i.topic_id === 7).length >= 3, "assigned topic (Ratio) is in the practice session");
  await pupil.goto(`${BASE}/home`);
  await pupil.getByRole("heading", { name: "Final check" }).waitFor();
  await pupil.getByRole("button", { name: "Start" }).click();
  await pupil.waitForURL(/\/session\//, { waitUntil: "commit" });
  const postAnswered = await doCheck(pupil, () => true);
  check(postAnswered === 20, "final check had the same 20 questions");

  console.log("Facilitator: results and CSV");
  await fac.reload();
  const resultRow = fac.locator("section", { hasText: "Results: starting check" }).locator("tbody tr").first();
  const gain = await resultRow.locator("td").last().innerText();
  check(/^\+\d/.test(gain), `Pupil 1 shows a positive gain (${gain})`);
  check(await visible(fac.getByText(/Group average/)), "group average gain shown");
  const csv = await (await fac.request.get(`${groupUrl}/export.csv`)).text();
  check(csv.includes('"Pupil 1"') && csv.includes("Gain (points)") && csv.split("\r\n").length >= 5, "CSV export has a row per pupil");

  console.log("Second facilitator sees nothing of the first");
  const other = await signIn(browser, `e2e-b-${stamp}@example.org`);
  check(await visible(other.getByText("No groups yet")), "new facilitator has no groups");
  await other.goto(groupUrl);
  await other.waitForURL(`${BASE}/facilitator`, { waitUntil: "commit" });
  check(true, "opening another facilitator's group redirects away");
  check((await other.request.get(`${groupUrl}/export.csv`)).status() === 404, "and its CSV is refused");

  console.log("Facilitator deletes the group");
  await fac.getByLabel("Group name to confirm").fill(`E2E group ${stamp}`);
  await fac.getByRole("button", { name: "Delete group and all its data" }).click();
  await fac.waitForURL(/deleted=1/, { waitUntil: "commit" });
  const { count } = await admin.from("pupils").select("id", { count: "exact", head: true }).in("code", codes);
  check(count === 0, "deleting the group removes its pupils");
  await pupil.goto(`${BASE}/home`);
  await pupil.waitForURL(/\/start/, { waitUntil: "commit" });
  check(true, "a deleted pupil's cookie no longer works");

  await browser.close();
  console.log(failures ? `\n${failures} check(s) failed` : "\nAll end-to-end checks passed");
  process.exit(failures ? 1 : 0);
}

main().catch(async (error) => {
  console.error(error);
  for (const page of openPages) {
    console.error("page:", page.url(), await page.getByRole("heading").allInnerTexts().catch(() => []));
    await page.screenshot({ path: `${SHOTS}/../failure-${openPages.indexOf(page)}.png` }).catch(() => {});
  }
  process.exit(1);
});
