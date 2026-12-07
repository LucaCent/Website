import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!reduce) {
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
}

gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((el) => {
    ScrollTrigger.create({
        trigger: el,
        start: "top 50%",
        end: "bottom 50%",
        onEnter: () => applyChapter(el),
        onEnterBack: () => applyChapter(el),
    });
});

function applyChapter(el: HTMLElement) {
    const cs = getComputedStyle(el);
    const bg = cs.getPropertyValue("--bg").trim();
    const fg = cs.getPropertyValue("--fg").trim();
    gsap.to(document.body, {
        backgroundColor: bg,
        color: fg,
        duration: reduce ? 0 : 0.6,
        ease: "power2.out",
        overwrite: true,
    });
}

// Set the colours once on load for the chapter at the viewport centre
const firstChapter = document.querySelector<HTMLElement>("[data-chapter]");
if (firstChapter) {
    applyChapter(firstChapter);
}

// Observe changes to data-theme attribute
const observer = new MutationObserver((mutationsList) => {
    for (const mutation of mutationsList) {
        if (mutation.type === "attributes" && mutation.attributeName === "data-theme") {
            const currentChapter = document.querySelector<HTMLElement>("[data-chapter]");
            if (currentChapter) {
                applyChapter(currentChapter);
            }
        }
    }
});

observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
