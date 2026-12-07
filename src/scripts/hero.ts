import gsap from "gsap";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (reduce) {
  document.documentElement.classList.remove("js");
} else {
  gsap.fromTo(
    ".hero-line-inner",
    { yPercent: 110, y: 0 },
    { yPercent: 0, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.2 },
  );
}

const hero = document.querySelector<HTMLElement>("#hero");
if (hero) {
  const cue = document.createElement("div");
  cue.className = "cue";
  cue.textContent = "Keep going";
  cue.setAttribute("aria-hidden", "true");
  hero.appendChild(cue);

  window.addEventListener(
    "scroll",
    () => cue.classList.toggle("is-hidden", window.scrollY > 40),
    { passive: true },
  );
}
