import gsap from "gsap";

interface Point {
  x: number;
  y: number;
}

/** A hand-drawn flourish: where it starts, the path text, where it ends and which way it is heading. */
interface Shape {
  enter: Point;
  d: string;
  exit: Point;
  tangent: Point;
}

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const main = document.querySelector<HTMLElement>("main");
const svg = document.querySelector<SVGSVGElement>("#journey-line");
const path = svg?.querySelector<SVGPathElement>("path") ?? null;

// Mapping from page height to path length, rebuilt whenever the layout changes.
let totalLength = 0;
let sampleY: number[] = [];
let sampleLength: number[] = [];

const n = (value: number) => value.toFixed(1);

function boxOf(el: Element, root: HTMLElement) {
  const r = el.getBoundingClientRect();
  const m = root.getBoundingClientRect();
  const left = r.left - m.left;
  const top = r.top - m.top;
  return { left, top, right: left + r.width, bottom: top + r.height, width: r.width, height: r.height };
}

/** A wavy underline that starts and ends in the margin around the element. */
function underline(el: Element, root: HTMLElement): Shape {
  const { left: L, right: R, bottom: B, width: w } = boxOf(el, root);
  const exit = { x: R + 36, y: B + 44 };
  const d =
    `C ${n(L - 8)} ${n(B + 8)} ${n(L + 8)} ${n(B + 12)} ${n(L + w * 0.3)} ${n(B + 9)} ` +
    `C ${n(L + w * 0.55)} ${n(B + 6)} ${n(L + w * 0.75)} ${n(B + 16)} ${n(R)} ${n(B + 8)} ` +
    `C ${n(R + 26)} ${n(B + 3)} ${n(R + 44)} ${n(B + 20)} ${n(exit.x)} ${n(exit.y)}`;
  return { enter: { x: L - 30, y: B + 20 }, d, exit, tangent: { x: 0, y: 1 } };
}

/** A loop drawn round the element, a little more than one full turn. */
function circle(el: Element, root: HTMLElement): Shape {
  const b = boxOf(el, root);
  const cx = (b.left + b.right) / 2;
  const cy = (b.top + b.bottom) / 2;
  const rx = b.width / 2 + 24;
  const ry = b.height / 2 + 16;
  const at = (deg: number): Point => ({
    x: cx - rx * Math.cos((deg * Math.PI) / 180),
    y: cy + ry * Math.sin((deg * Math.PI) / 180),
  });
  const overshoot = at(25);
  const exit = at(70);
  const arc = (x: number, y: number, scale = 1) => `A ${n(rx * scale)} ${n(ry * scale)} 0 0 0 ${n(x)} ${n(y)} `;
  const d =
    arc(cx, cy + ry) + arc(cx + rx, cy) + arc(cx, cy - ry) + arc(overshoot.x, overshoot.y) + arc(exit.x, exit.y, 1.07);
  return { enter: { x: cx - rx, y: cy }, d, exit, tangent: { x: 1, y: 0.3 } };
}

/** A waypoint the line simply passes through while heading down. */
function waypoint(x: number, y: number): Shape {
  return { enter: { x, y }, d: "", exit: { x, y }, tangent: { x: 0, y: 1 } };
}

function buildPath(root: HTMLElement): string {
  const width = root.clientWidth;
  const clampX = (x: number) => Math.min(width - 12, Math.max(12, x));
  const sections = [...root.querySelectorAll<HTMLElement>("[data-chapter]")];
  const shapes: Shape[] = [];

  sections.forEach((section, index) => {
    const anchor = section.querySelector<HTMLElement>("[data-line]");
    if (anchor) {
      shapes.push(anchor.dataset.line === "circle" ? circle(anchor, root) : underline(anchor, root));
    }
    const next = sections[index + 1];
    if (next) {
      // Swing across to the right-hand side in the gap between two chapters.
      shapes.push(waypoint(clampX(width * 0.84), boxOf(next, root).top + 40));
    }
  });

  const first = shapes[0];
  if (!first) return "";

  let d = `M -30 ${n(first.enter.y - 240)} C -30 ${n(first.enter.y - 120)} ${n(first.enter.x)} ${n(first.enter.y - 120)} ${n(first.enter.x)} ${n(first.enter.y)} ${first.d}`;
  let current = first;
  for (const shape of shapes.slice(1)) {
    const reach = Math.min(300, Math.max(60, (shape.enter.y - current.exit.y) * 0.45));
    d +=
      `C ${n(current.exit.x + current.tangent.x * reach)} ${n(current.exit.y + current.tangent.y * reach)} ` +
      `${n(shape.enter.x)} ${n(shape.enter.y - reach)} ${n(shape.enter.x)} ${n(shape.enter.y)} ${shape.d}`;
    current = shape;
  }
  return d;
}

/** Sample the path so scroll position can be turned into "how much line to draw". */
function measure(line: SVGPathElement) {
  totalLength = line.getTotalLength();
  sampleY = [];
  sampleLength = [];
  let highest = -Infinity;
  for (let length = 0; length <= totalLength; length += 6) {
    highest = Math.max(highest, line.getPointAtLength(length).y);
    sampleY.push(highest);
    sampleLength.push(length);
  }
  sampleY.push(Infinity);
  sampleLength.push(totalLength);
  line.style.strokeDasharray = `${totalLength}`;
}

function lengthAtY(y: number): number {
  let low = 0;
  let high = sampleY.length - 1;
  while (low < high) {
    const mid = (low + high) >> 1;
    if ((sampleY[mid] ?? Infinity) >= y) high = mid;
    else low = mid + 1;
  }
  return sampleLength[low] ?? totalLength;
}

function init(root: HTMLElement, line: SVGPathElement) {
  const draw = (immediate: boolean) => {
    const top = root.getBoundingClientRect().top + window.scrollY;
    const head = window.scrollY + window.innerHeight * 0.7 - top;
    const drawn = reduce ? totalLength : lengthAtY(head);
    gsap.to(line, {
      strokeDashoffset: totalLength - drawn,
      duration: immediate || reduce ? 0 : 0.5,
      ease: "power2.out",
      overwrite: true,
    });
  };

  const rebuild = () => {
    line.setAttribute("d", buildPath(root));
    measure(line);
    draw(true);
  };

  rebuild();
  window.addEventListener("scroll", () => draw(false), { passive: true });
  new ResizeObserver(rebuild).observe(root);
  void document.fonts.ready.then(rebuild);
}

if (main && path) init(main, path);
