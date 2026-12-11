import gsap from "gsap";
import handwriting from "../data/handwriting.json";
import { reduceMotion, scrollScale } from "./smooth";

/* ------------------------------------------------------------------ types */

interface Pt {
  x: number;
  y: number;
}
type Cubic = readonly [Pt, Pt, Pt, Pt];

/** One drawable thing: a flourish, a connector, or a handwritten phrase. */
interface Piece {
  kind: "ink" | "write";
  role: "flourish" | "connector" | "write";
  id: string; // writing only: the data-write id
  slot: HTMLElement | null; // writing only: the element it is written into
  chapterId: string;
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

const reduce = reduceMotion;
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
  return makePiece("ink", [[[from.exit, c1, c2, to.enter]]], from.exit, to.enter, from.outTan, to.inTan, "connector");
}

function makePiece(kind: Piece["kind"], strokes: Cubic[][], enter: Pt, exit: Pt, inTan: Pt, outTan: Pt, role: Piece["role"] = "flourish"): Piece {
  return { kind, role, id: "", slot: null, chapterId: "", strokes, enter, exit, inTan, outTan, els: [], lens: [], total: 0, sampleY: [], sampleLen: [], yStart: 0, yEnd: 0, start: 0, end: 0 };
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

/**
 * Lay a phrase out in its slot, wrapping words, and return it as pen strokes in page coordinates.
 * A chapter title (`data-title-write`) is written on one line at headline size, over the printed title.
 */
function writing(slot: HTMLElement, root: HTMLElement, id: string): { piece: Piece; height: number } | null {
  const phrase = (handwriting.phrases as Record<string, PhraseData>)[id];
  if (!phrase) return null;
  const isTitle = slot.hasAttribute("data-title-write");
  const box = boxOf(slot, root);
  const pageWidth = root.clientWidth;
  const size = isTitle
    ? parseFloat(getComputedStyle(slot).fontSize) * 1.12
    : Math.min(68, Math.max(40, pageWidth * 0.045));
  const s = size / handwriting.unitsPerEm;
  const lineHeight = size * 1.3;
  const maxWidth = isTitle ? Infinity : Math.max(160, box.width);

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
    const baseline = isTitle ? box.top + box.height * 0.8 : box.top + size * 0.95 + row * lineHeight;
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
  // A title is followed by a phrase on the same row; a phrase is followed by a drop to the next chapter.
  const piece = makePiece("write", strokes, first, last, isTitle ? unit(0.5, 1) : unit(1, 0.2), isTitle ? unit(1, 0.15) : unit(0.25, 1), "write");
  piece.id = id;
  piece.slot = slot;
  piece.chapterId = slot.closest<HTMLElement>("[data-chapter]")?.id ?? "";
  piece.autoplay = slot.hasAttribute("data-autoplay");
  return { piece, height: isTitle ? 0 : lines.length * lineHeight + size * 0.1 };
}

/* ------------------------------------------------------------ the journey */

const main = document.querySelector<HTMLElement>("main");
const svg = document.querySelector<SVGSVGElement>("#journey-line");
let pieces: Piece[] = [];
let timeline: Piece[] = [];
let target = 0; // where the pen "wants" to be, in page pixels from the top of <main>
let smooth = 0; // where it has got to

/** Writing runs on a clock, not on scroll distance, so a phrase can never scroll out of view half-written. */
interface WriteState {
  progress: number; // 0 to 1
  want: boolean;
}
const writeState = new Map<string, WriteState>();
const stateOf = (id: string): WriteState => {
  let st = writeState.get(id);
  if (!st) {
    st = { progress: 0, want: false };
    writeState.set(id, st);
  }
  return st;
};
const writeSeconds = (piece: Piece) => Math.min(2.6, Math.max(1.1, piece.total / 1100));

function build(root: HTMLElement, host: SVGSVGElement) {
  const width = root.clientWidth;
  const clampX = (x: number) => Math.min(width - 12, Math.max(12, x));
  const sections = [...root.querySelectorAll<HTMLElement>("[data-chapter]")];
  const slots = [...root.querySelectorAll<HTMLElement>("[data-write]")];

  // Phrases reserve their height, which can move everything below them; so lay out twice.
  for (const slot of slots) {
    slot.style.minHeight = "";
    const made = writing(slot, root, slot.dataset.write ?? "");
    if (made && made.height) slot.style.minHeight = `${Math.ceil(made.height)}px`;
  }
  const written = new Map<HTMLElement, Piece>();
  for (const slot of slots) {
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
    if (next) sequence.push(waypoint(clampX(width - 22), boxOf(next, root).top + 40));
  });

  const first = sequence[0];
  if (!first) return;
  const lead = P(-30, first.enter.y - 200);
  const startPiece = makePiece("ink", [], lead, lead, P(0, 1), unit(0.3, 1), "connector");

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
  timeline = all;

  // Scroll timeline for the pen travelling between and around things. Flourishes (loops and
  // underlines) get a minimum scroll distance proportional to their length so they are drawn
  // slowly; writing is not on this timeline's clock, it only needs to know where it sits.
  let previousEnd = -Infinity;
  for (const piece of timeline) {
    const minimum = piece.role === "flourish" ? Math.min(340, Math.max(160, piece.total * 0.3)) : piece.role === "write" ? 60 : 0;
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
    piece.start = Math.min(piece.start, piece.end - (piece.role === "write" ? 40 : 0));
    limit = piece.start;
  }

  // Bring a rebuilt page back to its current state (resize, fonts).
  for (const piece of pieces.filter((p) => p.role === "write")) {
    const st = stateOf(piece.id);
    if (piece.autoplay) {
      drawFraction(piece, intro.value);
    } else {
      drawFraction(piece, st.progress);
      applySolid(piece, st.progress >= 1, false);
    }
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

/** A written title turns solid: the printed title fades in as the pen strokes fade out. */
function applySolid(piece: Piece, solid: boolean, announce: boolean) {
  const slot = piece.slot;
  if (!slot || !slot.hasAttribute("data-title-write")) return;
  const was = slot.classList.contains("is-solid");
  slot.classList.toggle("is-solid", solid);
  for (const el of piece.els) {
    el.style.transition = "opacity 0.9s ease";
    el.style.opacity = solid ? "0" : "1";
  }
  if (announce && solid && !was) {
    window.dispatchEvent(new CustomEvent("chapter:solid", { detail: { id: piece.chapterId } }));
  }
}

/** Pen travelling between things: steady speed along the line, loosely tied to where the reader is. */
function render(head: number) {
  for (const piece of timeline) {
    if (piece.role === "write") continue;
    const span = piece.end - piece.start || 1;
    const linear = Math.min(1, Math.max(0, (head - piece.start) / span));
    if (head <= piece.start) drawFraction(piece, 0);
    else if (head >= piece.end) drawFraction(piece, 1);
    else if (piece.role === "flourish") drawFraction(piece, linear);
    else {
      // Connectors blend "where the reader is" with "steady pen speed", so long sweeping
      // curves do not whip across the page while the reader barely moves.
      const local = piece.yStart + ((head - piece.start) * (piece.yEnd - piece.yStart)) / span;
      const byHeight = lengthAtY(piece, local) / (piece.total || 1);
      drawFraction(piece, 0.5 * byHeight + 0.5 * linear);
    }
  }
}

function measureTarget(root: HTMLElement) {
  const top = root.getBoundingClientRect().top + window.scrollY;
  target = window.scrollY + window.innerHeight * 0.7 - top;
}

// The greeting writes itself once, on a timer. It keeps its progress across rebuilds (resize, fonts).
const intro = { value: 0, started: false };
let slowdown = 1;

function startIntro() {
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
  pieces.filter((p) => p.autoplay).forEach((piece) => drawFraction(piece, intro.value));
}

/** One animation frame: advance the handwriting clocks, move the pen, slow the scroll while writing. */
function tick() {
  const dt = Math.min(0.1, gsap.ticker.deltaRatio(60) / 60);
  const viewport = window.innerHeight;
  let gate = Infinity;
  let writing = false;
  let previousDone = true;

  for (const piece of timeline) {
    if (piece.role !== "write") continue;
    const st = stateOf(piece.id);
    const due = target >= piece.start && previousDone;
    if (due) st.want = true;
    else if (target < piece.start - viewport * 0.05) st.want = false;

    const before = st.progress;
    if (st.want && target > piece.end + viewport * 0.5) {
      st.progress = 1; // far behind the reader (a jump or a reload): do not make them wait
    } else if (st.want) {
      st.progress = Math.min(1, st.progress + dt / writeSeconds(piece));
    } else {
      st.progress = Math.max(0, st.progress - dt / 0.6);
    }
    if (st.progress !== before) {
      drawFraction(piece, st.progress);
      applySolid(piece, st.progress >= 1, true);
    }
    if (st.want && st.progress < 1) {
      gate = Math.min(gate, piece.end);
      writing = true;
    }
    if (target >= piece.start && st.progress < 1) previousDone = false;
  }

  // The pen after a phrase waits until the phrase is finished.
  const goal = Math.min(target, gate);
  if (Math.abs(goal - smooth) > 0.3) {
    smooth += (goal - smooth) * (1 - Math.pow(0.82, dt * 60));
    render(smooth);
  }

  // Slow the scroll while a phrase is being written, so it can be read as it appears.
  slowdown += ((writing ? 0.3 : 1) - slowdown) * Math.min(1, dt * 7);
  scrollScale.value = slowdown;
}

function start(root: HTMLElement) {
  document.documentElement.classList.add("handwriting-ready");
  startIntro();
  measureTarget(root);
  smooth = target;
  if (reduce) {
    for (const piece of timeline) {
      drawFraction(piece, 1);
      if (piece.role === "write") {
        stateOf(piece.id).progress = 1;
        applySolid(piece, true, false);
      }
    }
    return;
  }
  render(smooth);
}

if (main && svg) {
  const root = main;
  const host = svg;
  build(root, host);
  start(root);

  if (!reduce) {
    window.addEventListener("scroll", () => measureTarget(root), { passive: true });
    gsap.ticker.add(tick);
  }

  let timer = 0;
  let firstResize = true;
  const rebuild = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      build(root, host);
      start(root);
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
