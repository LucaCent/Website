// Generates src/data/handwriting.json: single-stroke pen paths for the phrases in
// src/data/phrases.json, so the journey line can "write" them as you scroll.
//
// Usage (only needed when a phrase changes):
//   npm install --no-save hersheytext
//   node scripts/make-handwriting.mjs
//
// Font: "EMS Allure" (single-line version of Allura), SIL Open Font License 1.1.
// See THIRD_PARTY_NOTICES.md.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fontFile = process.argv[2] ?? path.join(root, "node_modules/hersheytext/svg_fonts/EMSAllure.svg");
const phrases = JSON.parse(fs.readFileSync(path.join(root, "src/data/phrases.json"), "utf8"));
const xml = fs.readFileSync(fontFile, "utf8");

const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const defaultAdvance = Number(/<font [^>]*horiz-adv-x="([\d.]+)"/.exec(xml)?.[1] ?? 500);
const glyphs = {};
for (const m of xml.matchAll(/<glyph\b([^>]*?)\/>/g)) {
  const unicode = /unicode="([^"]*)"/.exec(m[1])?.[1];
  if (unicode === undefined) continue;
  glyphs[unescape(unicode)] = {
    d: /\bd="([^"]*)"/.exec(m[1])?.[1] ?? "",
    advance: Number(/horiz-adv-x="([\d.]+)"/.exec(m[1])?.[1] ?? defaultAdvance),
  };
}

/** Parse the absolute M / L / C commands used by this font into point lists (curves are sampled). */
function subpaths(d) {
  const nums = (s) => s.trim().split(/[\s,]+/).filter(Boolean).map(Number);
  const out = [];
  let cur = null;
  for (const m of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const v = nums(m[2]);
    if (m[1] === "M") { cur = [[v[0], v[1]]]; out.push(cur); }
    else if (m[1] === "L") { for (let i = 0; i < v.length; i += 2) cur.push([v[i], v[i + 1]]); }
    else {
      for (let i = 0; i < v.length; i += 6) {
        const [x0, y0] = cur[cur.length - 1];
        for (let t = 1; t <= 8; t++) {
          const u = t / 8, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), e = u ** 3;
          cur.push([a * x0 + b * v[i] + c * v[i + 2] + e * v[i + 4], a * y0 + b * v[i + 1] + c * v[i + 3] + e * v[i + 5]]);
        }
      }
    }
  }
  return out;
}

/** Ramer-Douglas-Peucker: drop points that do not change the shape. */
function simplify(pts, tolerance) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1;
  let worst = 0, index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const dist = Math.abs((by - ay) * pts[i][0] - (bx - ax) * pts[i][1] + bx * ay - by * ax) / len;
    if (dist > worst) { worst = dist; index = i; }
  }
  if (worst <= tolerance) return [pts[0], pts[pts.length - 1]];
  return [...simplify(pts.slice(0, index + 1), tolerance).slice(0, -1), ...simplify(pts.slice(index), tolerance)];
}

/** Catmull-Rom through the points, as flat cubic Bezier numbers: x0 y0 then (c1 c2 end) repeated. */
function smooth(pts) {
  const r = (n) => Math.round(n * 10) / 10;
  const flat = [r(pts[0][0]), r(pts[0][1])];
  if (pts.length === 1) pts.push([pts[0][0] + 0.5, pts[0][1]]);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    flat.push(
      r(p1[0] + (p2[0] - p0[0]) / 6), r(p1[1] + (p2[1] - p0[1]) / 6),
      r(p2[0] - (p3[0] - p1[0]) / 6), r(p2[1] - (p3[1] - p1[1]) / 6),
      r(p2[0]), r(p2[1]),
    );
  }
  return flat;
}

function wordOf(text) {
  let x = 0;
  const strokes = [];
  for (const ch of text) {
    const glyph = glyphs[ch];
    if (!glyph) throw new Error(`No glyph for "${ch}" in ${path.basename(fontFile)}`);
    for (const sub of subpaths(glyph.d)) {
      strokes.push(smooth(simplify(sub.map(([px, py]) => [px + x, py]), 4)));
    }
    x += glyph.advance;
  }
  return { text, width: Math.round(x), strokes };
}

const out = { font: "EMS Allure (SIL OFL 1.1)", unitsPerEm: 1000, space: glyphs[" "]?.advance ?? 260, phrases: {} };
for (const [id, text] of Object.entries(phrases)) {
  out.phrases[id] = { text, words: text.split(" ").map(wordOf) };
}
const target = path.join(root, "src/data/handwriting.json");
fs.writeFileSync(target, JSON.stringify(out));
console.log(`Wrote ${path.relative(root, target)} (${(fs.statSync(target).size / 1024).toFixed(1)} KB)`);
