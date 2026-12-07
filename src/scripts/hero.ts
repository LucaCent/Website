import gsap from 'gsap';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion)').matches;

if (prefersReducedMotion) {
  document.documentElement.classList.remove('js');
} else {
  document.documentElement.classList.add('js');
  gsap.fromTo(".hero-line-inner", { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.2, clearProps: "transform" });
}

const hero = document.querySelector('.hero');
if (hero) {
  const cue = document.createElement('div');
  cue.classList.add('cue');
  cue.textContent = 'Keep going';
  hero.appendChild(cue);

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      gsap.to(cue, { opacity: 0, duration: 0.5 });
    }
  });
}
