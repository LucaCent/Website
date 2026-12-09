import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenis, reduceMotion } from "./smooth";

gsap.registerPlugin(ScrollTrigger);

const reduce = reduceMotion;

// State and helpers are declared BEFORE any trigger is created: ScrollTrigger
// can fire onToggle synchronously during create(), and `let` is not hoisted.
let activeChapter: HTMLElement | null = null;

/** A chapter whose title is written by hand keeps the previous colours until the title solidifies. */
function waitingForTitle(el: HTMLElement): boolean {
    // Without the handwriting layer (no JS errors, reduced motion) the colours never wait.
    if (reduce || !document.documentElement.classList.contains("handwriting-ready")) return false;
    const title = el.querySelector("[data-title-write]");
    return title !== null && !title.classList.contains("is-solid");
}

function applyChapter(el: HTMLElement, immediate = false, seconds = 0.6) {
    activeChapter = el;
    const cs = getComputedStyle(el);
    const bg = cs.getPropertyValue("--bg").trim();
    const fg = cs.getPropertyValue("--fg").trim();
    gsap.to(document.body, {
        backgroundColor: bg,
        color: fg,
        duration: reduce || immediate ? 0 : seconds,
        ease: "power2.out",
        overwrite: true,
    });
}

if (lenis) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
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
            if (self.isActive && !waitingForTitle(el)) applyChapter(el);
        },
    });
});

// A theme change re-applies the active chapter's colours instantly.
new MutationObserver(() => {
    if (activeChapter) applyChapter(activeChapter, true);
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

// The journey line announces when a handwritten title has turned solid: that is the
// moment the page changes colour, so the two read as one motion.
window.addEventListener("chapter:solid", (event) => {
    const id = (event as CustomEvent<{ id: string }>).detail.id;
    const el = document.getElementById(id);
    if (el) applyChapter(el, false, 0.9);
});
