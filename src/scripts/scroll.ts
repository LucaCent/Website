import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// State and helpers are declared BEFORE any trigger is created: ScrollTrigger
// can fire onToggle synchronously during create(), and `let` is not hoisted.
let activeChapter: HTMLElement | null = null;

function applyChapter(el: HTMLElement, immediate = false) {
    activeChapter = el;
    const cs = getComputedStyle(el);
    const bg = cs.getPropertyValue("--bg").trim();
    const fg = cs.getPropertyValue("--fg").trim();
    gsap.to(document.body, {
        backgroundColor: bg,
        color: fg,
        duration: reduce || immediate ? 0 : 0.6,
        ease: "power2.out",
        overwrite: true,
    });
}

if (!reduce) {
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
}

const chapters = gsap.utils.toArray<HTMLElement>("[data-chapter]");

// Colours for the chapter at the viewport centre on load (correct after a mid-page reload).
const initialChapter =
    document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)?.closest<HTMLElement>("[data-chapter]") ??
    chapters[0];
if (initialChapter) {
    applyChapter(initialChapter, true);
}

chapters.forEach((el) => {
    ScrollTrigger.create({
        trigger: el,
        start: "top 50%",
        end: "bottom 50%",
        onToggle: (self) => {
            if (self.isActive) applyChapter(el);
        },
    });
});

// A theme change re-applies the active chapter's colours instantly.
new MutationObserver(() => {
    if (activeChapter) applyChapter(activeChapter, true);
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
