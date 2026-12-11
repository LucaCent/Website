// Smoke test: loads the running site in headless Chromium and checks the
// behaviour that type-checking cannot see. Usage: node tests/smoke.mjs [url]
import { chromium } from "playwright";

const base = process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:4321/Website/";
const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${message}`);
  if (!ok) failures.push(message);
};
const settle = (page, ms = 1800) => page.waitForTimeout(ms);

const browser = await chromium.launch();

async function openPage(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  const page = await context.newPage();
  await page.addInitScript(() => {
    // Record the first hero line's vertical offset every frame, so the reveal can be checked.
    window.__hero = [];
    const t0 = performance.now();
    const tick = () => {
      const el = document.querySelector(".hero-line-inner");
      if (el) window.__hero.push([Math.round(performance.now() - t0), new DOMMatrixReadOnly(getComputedStyle(el).transform).m42]);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const problems = [];
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    // Generic "Failed to load resource" lines carry no URL; same-origin failures are caught below.
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) problems.push(`console.error: ${m.text()}`);
  });
  page.on("response", (r) => {
    if (r.url().startsWith(new URL(base).origin) && r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  await page.goto(base);
  await settle(page, 2500); // let the hero reveal finish
  return { context, page, problems };
}

const bodyBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const chapterBg = (page, id) =>
  page.evaluate((chapterId) => {
    // Resolve the chapter's --bg token to an rgb() string the same way the browser paints it.
    const el = document.getElementById(chapterId);
    const probe = document.createElement("div");
    probe.style.backgroundColor = getComputedStyle(el).getPropertyValue("--bg").trim();
    document.body.appendChild(probe);
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
  }, id);

for (const scheme of ["light", "dark"]) {
  const { context, page, problems } = await openPage({ colorScheme: scheme });
  const ids = await page.evaluate(() => [...document.querySelectorAll("[data-chapter]")].map((e) => e.id));

  check(ids.length === 5, `${scheme}: five chapters present (${ids.length})`);
  check((await page.locator("main h1").count()) === 1, `${scheme}: exactly one <h1> in <main>`);

  const reveal = await page.evaluate(() => window.__hero);
  const midFrames = reveal.filter(([, y]) => y > 1 && y < 100).length;
  check(midFrames >= 10, `${scheme}: hero reveal is animated, not a jump (${midFrames} in-between frames)`);

  const lineOffsets = await page.evaluate(() =>
    [...document.querySelectorAll(".hero-line-inner")].map((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m42),
  );
  check(lineOffsets.length > 0 && lineOffsets.every((y) => y === 0), `${scheme}: hero lines end fully revealed (offsets ${lineOffsets})`);

  for (let i = 0; i < ids.length; i++) {
    await page.evaluate((id) => window.scrollTo(0, document.getElementById(id).offsetTop), ids[i]);
    // A hand-written title keeps the old colours until it has been written, so it needs longer.
    const written = await page.evaluate((id) => document.getElementById(id).querySelector("[data-title-write]") !== null, ids[i]);
    await settle(page, 1800);
    // Poll rather than sleep: the colours change once the pen has finished writing the title.
    for (let waited = 0; written && waited < 12000 && (await bodyBg(page)) !== (await chapterBg(page, ids[i])); waited += 500) {
      await settle(page, 500);
    }
    check((await bodyBg(page)) === (await chapterBg(page, ids[i])), `${scheme}: background matches chapter "${ids[i]}"`);
    if (written) {
      const title = await page.evaluate((id) => {
        const el = document.getElementById(id).querySelector("[data-title-write]");
        return { solid: el.classList.contains("is-solid"), opacity: getComputedStyle(el.querySelector(".title-printed")).opacity };
      }, ids[i]);
      check(title.solid && title.opacity === "1", `${scheme}: written title "${ids[i]}" solidified (opacity ${title.opacity})`);
    }
  }

  // The journey line is fully drawn at the bottom of the page and never causes sideways scrolling.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await settle(page, 2200);
  const strokes = await page.evaluate(() => {
    const all = [...document.querySelectorAll("#journey-line path")];
    return { total: all.length, hidden: all.filter((p) => p.style.visibility === "hidden").length };
  });
  check(strokes.total > 100 && strokes.hidden === 0, `${scheme}: line and handwriting fully drawn at page bottom (${strokes.total - strokes.hidden}/${strokes.total} strokes)`);
  check(
    await page.evaluate(() => document.documentElement.classList.contains("handwriting-ready") && document.body.textContent.includes("Working towards Security+")),
    `${scheme}: handwritten text is still real text in the page`,
  );
  check((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${scheme}: no horizontal overflow`);

  // The interactive lab plan: every part is present, selecting one shows its panel, keyboard focus does too.
  check((await page.locator(".lab-node").count()) === 12, `${scheme}: lab plan has all 12 parts`);
  await page.locator('[data-node="bobcat"]').click();
  check(
    (await page.locator("#lab-panel-bobcat").isVisible()) && (await page.locator("#lab-panel-pi").isHidden()) &&
      (await page.locator("#lab-panel-bobcat").innerText()).includes("Role to be decided"),
    `${scheme}: choosing the Bobcat shows its panel and hides the others`,
  );
  await page.locator('[data-node="pi"]').focus();
  check(await page.locator("#lab-panel-pi").isVisible(), `${scheme}: keyboard focus selects a lab part`);

  // Theme flip while on a later chapter must repaint with THAT chapter's colours.
  await page.evaluate(() => window.scrollTo(0, document.getElementById("dissertation").offsetTop));
  await settle(page);
  await page.click("#theme-toggle");
  await settle(page, 900);
  check((await bodyBg(page)) === (await chapterBg(page, "dissertation")), `${scheme}: theme flip repaints the active chapter`);

  check(problems.length === 0, `${scheme}: no console errors${problems.length ? " -> " + problems.join(" | ") : ""}`);
  await context.close();
}

{
  // On a phone the lab plan is a plain grouped list, not the diagram.
  const { context, page, problems } = await openPage({ viewport: { width: 390, height: 800 } });
  check(
    (await page.locator(".lab-list").isVisible()) && (await page.locator(".lab-map").isHidden()),
    "mobile: lab plan shows as a list",
  );
  check((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, "mobile: no horizontal overflow");
  check(problems.length === 0, "mobile: no console errors");
  await context.close();
}

{
  const { context, page, problems } = await openPage({ reducedMotion: "reduce" });
  const offsets = await page.evaluate(() =>
    [...document.querySelectorAll(".hero-line-inner")].map((e) => new DOMMatrixReadOnly(getComputedStyle(e).transform).m42),
  );
  check(offsets.every((y) => y === 0), "reduced motion: hero text visible immediately");
  const title = await page.evaluate(() => {
    const el = document.querySelector("[data-title-write]");
    return el && { solid: el.classList.contains("is-solid"), opacity: getComputedStyle(el.querySelector(".title-printed")).opacity };
  });
  check(!title || (title.solid && title.opacity === "1"), "reduced motion: written titles are printed, not waiting for the pen");
  check(problems.length === 0, "reduced motion: no console errors");
  await context.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} check(s) failed` : "\nAll checks passed");
process.exit(failures.length ? 1 : 0);
