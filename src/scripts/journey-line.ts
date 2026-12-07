import gsap from "gsap";
import handwriting from "../data/handwriting.json";

/* ------------------------------------------------------------------ types */

interface Pt {
  x: number;
  y: number;
}
type Cubic = readonly [Pt, Pt, Pt, Pt];

/** One drawable thing: a flourish, a connector, or a handwritten phrase. */
interface Piece {
  kind: "ink" | "write";
  strokes: Cubic[][]; // ink has exactly one stroke; writing has one per pen stroke
  enter: Pt;
  exit: Pt;
  inTan: Pt; // direction the pen is travelling when it arrives
  outTan: Pt; // direction the pen is travelling when it leaves
  autoplay?: boolean; // drawn on a timer when the page loads, not by scrolling
  // filled in by prepare():
  els: SVGPathElement[];
  lens: number[];
  total: number;
  sampleY: number[]; // running maximum of y along the stroke (ink only)
  sampleLen: number[];
  yStart: number;
  yEnd: number;
  start: number; // scroll positions (px from the top of <main>) between which it is drawn
  end: number;
}

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NS = "http://www.w3.org/2000/svg";

/* --------------------------------------------------------------- geometry */

const P = (x: number, y: number): Pt => ({ x, y });
const n1 = (v: number) => Math.round(v * 10) / 10;

function bez(c: Cubic, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const d = 3 * u * t * t;
  const e = t * t * t;
  return P(a * c[0].x + b * c[1].x + d * c[2].x + e * c[3].x, a * c[0].y + b * c[1].y + d * c[2].y + e * c[3].y);
}

function pathData(curves: Cubic[]): string {
  const first = curves[0];
  if (!first) return "";
  let d = `M${n1(first[0].x)} ${n1(first[0].y)}`;
  for (const c of curves) d += `C${n1(c[1].x)} ${n1(c[1].y)} ${n1(c[2].x)} ${n1(c[2].y)} ${n1(c[3].x)} ${n1(c[3].y)}`;
  return d;
}

/** Points along a stroke with cumulative length, so scroll position can be mapped to "how much has been drawn". */
function flatten(curves: Cubic[], stepsPerCurve = 14) {
  const ys: number[] = [];
  const lens: number[] = [];
  let length = 0;
  let highest = -Infinity;
  let prev: Pt | null = null;
  for (const c of curves) {
    for (let i = prev ? 1 : 0; i <= stepsPerCurve; i++) {
      const p = bez(c, i / stepsPerCurve);
      if (prev) length += Math.hypot(p.x - prev.x, p.y - prev.y);
      highest = Math.max(highest, p.y);
      ys.push(highest);
      lens.push(length);
      prev = p;
    }
  }
  return { ys, lens, length };
}

function unit(x: number, y: number): Pt {
  const m = Math.hypot(x, y) || 1;
  return P(x / m, y / m);
}

/** Cubic that joins two pieces, leaving along `outTan` and arriving along `inTan`. */
function connector(from: Piece, to: Piece, width: number): Piece {
  const dist = Math.hypot(to.enter.x - from.exit.x, to.enter.y - from.exit.y);
  const k = Math.min(320, Math.max(40, dist * 0.42));
  const clampX = (x: number) => Math.min(width + 30, Math.max(-30, x));
  const c1 = P(clampX(from.exit.x + from.outTan.x * k), from.exit.y + from.outTan.y * k);
  const c2 = P(clampX(to.enter.x - to.inTan.x * k), to.enter.y - to.inTan.y * k);
  return makePiece("ink", [[[from.exit, c1, c2, to.enter]]], from.exit, to.enter, from.outTan, to.inTan);
}

function makePiece(kind: Piece["kind"], strokes: Cubic[][], enter: Pt, exit: Pt, inTan: Pt, outTan: Pt): Piece {
  return { kind, strokes, enter, exit, inTan, outTan, els: [], lens: [], total: 0, sampleY: [], sampleLen: [], yStart: 0, yEnd: 0, start: 0, end: 0 };
}

/* ----------------------------------------------------------- flourishes */

function boxOf(el: Element, root: HTMLElement) {
  const r = el.getBoundingClientRect();
  const m = root.getBoundingClientRect();
  const left = r.left - m.left;
  const top = r.top - m.top;
  return { left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height };
}

/** Round the left end of the word in one sweep, run under it, and leave with a gentle flick. */
function underline(el: Element, root: HTMLElement): Piece {
  const { left: L, top: T, right: R, bottom: B, width: w, height: h } = boxOf(el, root);
  const enter = P(Math.max(14, L - 18), T + h * 0.12);
  const a = P(L + w * 0.14, B + 12);
  const mid = P(L + w * 0.55, B + 12);
  const end = P(R + 8, B + 9);
  const exit = P(R + 46, B + 14);
  const curves: Cubic[] = [
    [enter, P(enter.x - 4, T + h * 0.75), P(L + 4, B + 20), a],
    [a, P(L + w * 0.28, B + 6), P(L + w * 0.42, B + 17), mid],
    [mid, P(L + w * 0.7, B + 7), P(R - 20, B + 15), end],
    [end, P(R + 20, B + 3), P(R + 34, B + 7), exit],
  ];
  return makePiece("ink", [curves], enter, exit, unit(-0.2, 1), unit(1, 0.12));
}

/** A loop drawn round the word, a little more than one full turn. */
function circle(el: Element, root: HTMLElement): Piece {
  const b = boxOf(el, root);
  const cx = (b.left + b.right) / 2;
  const cy = (b.top + b.bottom) / 2;
  const rx = b.width / 2 + 24;
  const ry = b.height / 2 + 16;
  const at = (deg: number, s = 1): Pt => P(cx - rx * s * Math.cos((deg * Math.PI) / 180), cy + ry * s * Math.sin((deg * Math.PI) / 180));
  const curves: Cubic[] = [];
  const sweep = [0, 90, 180, 270, 385, 450, 520];
  for (let i = 0; i < sweep.length - 1; i++) {
    const a0 = sweep[i] ?? 0;
    const a1 = sweep[i + 1] ?? 0;
    const s0 = a0 > 270 ? 1 + 0.09 * ((a0 - 270) / 250) : 1;
    const s1 = a1 > 270 ? 1 + 0.09 * ((a1 - 270) / 250) : 1;
    const p0 = curves.length ? (curves[curves.length - 1] as Cubic)[3] : at(a0, s0);
    const p3 = at(a1, s1);
    const k = (4 / 3) * Math.tan(((a1 - a0) * Math.PI) / 180 / 4);
    const d0 = P(rx * s0 * Math.sin((a0 * Math.PI) / 180), ry * s0 * Math.cos((a0 * Math.PI) / 180));
    const d1 = P(rx * s1 * Math.sin((a1 * Math.PI) / 180), ry * s1 * Math.cos((a1 * Math.PI) / 180));
    curves.push([p0, P(p0.x + k * d0.x, p0.y + k * d0.y), P(p3.x - k * d1.x, p3.y - k * d1.y), p3]);
  }
  const last = curves[curves.length - 1] as Cubic;
  // The pen finishes at the lower right, heading up and away, ready for whatever comes next.
  return makePiece("ink", [curves], at(0), last[3], P(0, 1), unit(0.6, -0.8));
}

function waypoint(x: number, y: number): Piece {
  const p = P(x, y);
  return makePiece("ink", [], p, p, P(0, 1), P(0, 1));
}

/* ------------------------------------------------------------ handwriting */

type PhraseData = (typeof handwriting.phrases)[keyof typeof handwriting.phrases];

/** Lay a phrase out in the slot, wrapping words, and return it as pen strokes in page coordinates. */
function writing(slot: HTMLElement, root: HTMLElement, id: string): { piece: Piece; height: number } | null {
  const phrase = (handwriting.phrases as Record<string, PhraseData>)[id];
  if (!phrase) return null;
  const box = boxOf(slot, root);
  const pageWidth = root.clientWidth;
  const size = Math.min(68, Math.max(40, pageWidth * 0.045));
  const s = size / handwriting.unitsPerEm;
  const lineHeight = size * 1.3;
  const maxWidth = Math.max(160, box.width);

  const lines: { x: number; word: PhraseData["words"][number] }[][] = [[]];
  let x = 0;
  for (const word of phrase.words) {
    const w = word.width * s;
    if (x > 0 && x + w > maxWidth) {
      lines.push([]);
      x = 0;
    }
    (lines[lines.length - 1] as { x: number; word: typeof word }[]).push({ x, word });
    x += w + handwriting.space * s;
  }

  const strokes: Cubic[][] = [];
  lines.forEach((line, row) => {
    const baseline = box.top + size * 0.95 + row * lineHeight;
    for (const { x: wx, word } of line) {
      for (const flat of word.strokes) {
        const pts: Pt[] = [];
        for (let i = 0; i < flat.length; i += 2) pts.push(P(box.left + wx + (flat[i] ?? 0) * s, baseline - (flat[i + 1] ?? 0) * s));
        const curves: Cubic[] = [];
        for (let i = 0; i + 3 < pts.length; i += 3) curves.push([pts[i] as Pt, pts[i + 1] as Pt, pts[i + 2] as Pt, pts[i + 3] as Pt]);
        if (curves.length) strokes.push(curves);
      }
    }
  });
  const first = strokes[0]?.[0]?.[0];
  const lastStroke = strokes[strokes.length - 1];
  const last = lastStroke?.[lastStroke.length - 1]?.[3];
  if (!first || !last) return null;
  const piece = makePiece("write", strokes, first, last, unit(1, 0.2), unit(0.25, 1));
  piece.autoplay = slot.hasAttribute("data-autoplay");
  return { piece, height: lines.length * lineHeight + size * 0.1 };
}

/* ------------------------------------------------------------ the journey */

const main = document.querySelector<HTMLElement>("main");
const svg = document.querySelector<SVGSVGElement>("#journey-line");
let pieces: Piece[] = [];
let timeline: Piece[] = [];
let target = 0;
let smooth = 0;

function build(root: HTMLElement, host: SVGSVGElement) {
  const width = root.clientWidth;
  const clampX = (x: number) => Math.min(width - 12, Math.max(12, x));
  const sections = [...root.querySelectorAll<HTMLElement>("[data-chapter]")];

  // Handwriting first: slots reserve their height, which can move everything below them.
  const written = new Map<HTMLElement, Piece>();
  for (const slot of root.querySelectorAll<HTMLElement>("[data-write]")) {
    slot.style.minHeight = "";
    const made = writing(slot, root, slot.dataset.write ?? "");
    if (made) {
      slot.style.minHeight = `${Math.ceil(made.height)}px`;
      written.set(slot, made.piece);
    }
  }
  // Re-measure: reserving the heights may have moved the page, so lay the phrases out again.
  written.clear();
  for (const slot of root.querySelectorAll<HTMLElement>("[data-write]")) {
    const made = writing(slot, root, slot.dataset.write ?? "");
    if (made) written.set(slot, made.piece);
  }

  const sequence: Piece[] = [];
  const free: Piece[] = [];
  sections.forEach((section, index) => {
    const anchor = section.querySelector<HTMLElement>("[data-line]");
    if (anchor) sequence.push(anchor.dataset.line === "circle" ? circle(anchor, root) : underline(anchor, root));
    for (const slot of section.querySelectorAll<HTMLElement>("[data-write]")) {
      const piece = written.get(slot);
      if (!piece) continue;
      (piece.autoplay ? free : sequence).push(piece);
    }
    const next = sections[index + 1];
    if (next) sequence.push(waypoint(clampX(width * 0.84), boxOf(next, root).top + 40));
  });

  const first = sequence[0];
  if (!first) return;
  const lead = P(-30, first.enter.y - 200);
  const startPiece = makePiece("ink", [], lead, lead, P(0, 1), unit(0.3, 1));

  const chain: Piece[] = [startPiece, ...sequence];
  const all: Piece[] = [];
  chain.forEach((piece, i) => {
    const prev = chain[i - 1];
    if (prev) all.push(connector(prev, piece, width));
    if (piece.strokes.length) all.push(piece);
  });

  host.replaceChildren();
  for (const piece of [...all, ...free]) {
    piece.els = piece.strokes.map((curves) => {
      const el = document.createElementNS(NS, "path");
      el.setAttribute("d", pathData(curves));
      host.appendChild(el);
      return el;
    });
    prepare(piece);
  }
  pieces = [...all, ...free];

  // Scroll timeline: pieces are drawn one after another; handwriting gets a minimum scroll distance
  // so it is written visibly instead of snapping on.
  timeline = all;
  let previousEnd = -Infinity;
  for (const piece of timeline) {
    const minimum = piece.kind === "write" ? Math.min(520, Math.max(200, piece.total / 4)) : 0;
    piece.start = Math.max(piece.yStart, previousEnd);
    piece.end = Math.max(piece.yEnd, piece.start + minimum);
    previousEnd = piece.end;
  }

  // Everything must be finished by the time the reader reaches the bottom of the page.
  const top = root.getBoundingClientRect().top + window.scrollY;
  let limit = document.documentElement.scrollHeight - window.innerHeight * 0.3 - top - 8;
  for (let i = timeline.length - 1; i >= 0; i--) {
    const piece = timeline[i] as Piece;
    piece.end = Math.min(piece.end, limit);
    piece.start = Math.min(piece.start, piece.end - (piece.kind === "write" ? 80 : 0));
    limit = piece.start;
  }
}

function prepare(piece: Piece) {
  piece.lens = [];
  piece.total = 0;
  piece.yStart = piece.enter.y;
  let highest = -Infinity;
  piece.strokes.forEach((curves, i) => {
    const flat = flatten(curves);
    piece.lens.push(flat.length);
    piece.total += flat.length;
    highest = Math.max(highest, flat.ys[flat.ys.length - 1] ?? -Infinity);
    if (piece.kind === "ink" && i === 0) {
      piece.sampleY = flat.ys;
      piece.sampleLen = flat.lens;
    }
  });
  piece.yEnd = highest;
}

const lastDrawn = new WeakMap<SVGPathElement, number>();

function show(el: SVGPathElement, length: number, drawn: number) {
  const value = drawn <= 0.5 ? 0 : drawn >= length - 0.5 ? length : Math.round(drawn * 2) / 2;
  if (lastDrawn.get(el) === value) return;
  lastDrawn.set(el, value);
  if (value === 0) {
    el.style.visibility = "hidden"; // avoids round caps showing as dots before drawing starts
  } else {
    el.style.visibility = "visible";
    el.style.strokeDasharray = value === length ? "none" : `${length} ${length + 4}`;
    el.style.strokeDashoffset = value === length ? "0" : `${length - value}`;
  }
}

function lengthAtY(piece: Piece, y: number): number {
  const ys = piece.sampleY;
  let low = 0;
  let high = ys.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((ys[mid] ?? Infinity) >= y) high = mid;
    else low = mid + 1;
  }
  return piece.sampleLen[low] ?? piece.total;
}

/** Draw `amount` (0 to 1) of a piece. */
function drawFraction(piece: Piece, amount: number) {
  let remaining = amount * piece.total;
  piece.els.forEach((el, i) => {
    const length = piece.lens[i] ?? 0;
    show(el, length, Math.min(length, Math.max(0, remaining)));
    remaining -= length;
  });
}

function render(head: number) {
  for (const piece of timeline) {
    if (head <= piece.start) drawFraction(piece, 0);
    else if (head >= piece.end) drawFraction(piece, 1);
    else if (piece.kind === "write") drawFraction(piece, (head - piece.start) / (piece.end - piece.start));
    else {
      const span = piece.end - piece.start || 1;
      const local = piece.yStart + ((head - piece.start) * (piece.yEnd - piece.yStart)) / span;
      drawFraction(piece, lengthAtY(piece, local) / (piece.total || 1));
    }
  }
}

function measureTarget(root: HTMLElement) {
  const top = root.getBoundingClientRect().top + window.scrollY;
  target = window.scrollY + window.innerHeight * 0.7 - top;
}

// The greeting writes itself once, on a timer. It keeps its progress across rebuilds (resize, fonts).
const intro = { value: 0, started: false };

function play(root: HTMLElement) {
  document.documentElement.classList.add("handwriting-ready");
  const greeting = pieces.filter((p) => p.autoplay);
  const drawGreeting = () => greeting.forEach((piece) => drawFraction(piece, intro.value));

  if (reduce) {
    intro.value = 1;
  } else if (!intro.started) {
    intro.started = true;
    gsap.to(intro, {
      value: 1,
      duration: 2,
      delay: 1.3, // after the name has been revealed
      ease: "sine.inOut",
      onUpdate: () => pieces.filter((p) => p.autoplay).forEach((piece) => drawFraction(piece, intro.value)),
    });
  }
  drawGreeting();

  measureTarget(root);
  smooth = target;
  render(reduce ? Infinity : smooth);
}

if (main && svg) {
  const root = main;
  const host = svg;
  build(root, host);
  play(root);

  if (!reduce) {
    window.addEventListener("scroll", () => measureTarget(root), { passive: true });
    gsap.ticker.add(() => {
      if (Math.abs(target - smooth) < 0.4) return;
      smooth += (target - smooth) * 0.2;
      render(smooth);
    });
  }

  let timer = 0;
  let firstResize = true;
  const rebuild = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      build(root, host);
      play(root);
    }, 120);
  };
  new ResizeObserver(() => {
    if (firstResize) {
      firstResize = false;
      return;
    }
    rebuild();
  }).observe(root);
  void document.fonts.ready.then(rebuild);
}
