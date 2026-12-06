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
    const { backgroundColor, color } = getComputedStyle(el);
    ScrollTrigger.create({
        trigger: el,
        start: "top 50%",
        end: "bottom 50%",
        onToggle: () => updateBodyColors(backgroundColor, color),
        onEnter: () => updateBodyColors(backgroundColor, color),
        onEnterBack: () => updateBodyColors(backgroundColor, color),
    });
});

function updateBodyColors(backgroundColor: string, color: string) {
    gsap.to(document.body, {
        backgroundColor: backgroundColor.trim(),
        color: color.trim(),
        duration: reduce ? 0 : 0.6,
        ease: "power2.out",
        overwrite: true,
    });
}

// Set the colours once on load for the first chapter in view
const firstChapter = document.querySelector("[data-chapter]");
if (firstChapter) {
    const { backgroundColor, color } = getComputedStyle(firstChapter);
    updateBodyColors(backgroundColor, color);
}
