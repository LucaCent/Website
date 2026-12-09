# Agent instructions

## Project
Personal portfolio site: Astro + TypeScript (strict), plain CSS with design
tokens, GSAP (ScrollTrigger) and Lenis. One SVG line runs through the page
chapters and a small figure walks along it. Tokens live in
`src/styles/tokens.css`; `scroll.ts` animates the body colours per chapter.

## Commands
- Dev server: `npx astro dev --background` (`astro dev stop` to stop)
- Check: `npx astro check`   Build: `npm run build`
- Smoke test (dev server running): `npm run smoke`
Run check and build before saying a task is finished.

## How to work
- Change only what the ticket asks. Edit surgically: when you change a CSS
  rule or a function, keep every existing line unless the ticket says to
  remove it. Never rewrite or shorten a whole file.
- You cannot see a browser. End every task by listing what the human must
  look at (page, theme, width) and what the browser console should show.

## Code rules
- TypeScript strict, no `any`. Astro props: `interface Props` then
  `const { title = "x" } = Astro.props;`. Never write `name: value` lines
  in frontmatter. Style a wrapper `<div>` around a `<slot />`.
- Declare every `let`/`const` and function BEFORE code that may call it.
  ScrollTrigger and observers can fire callbacks synchronously at setup.
- GSAP: never animate `transform` on an element whose CSS also sets
  `transform` (GSAP reads it as pixel offsets). Put start states in the
  tween: `fromTo` with explicit `y: 0`. No `clearProps` on CSS-set properties.
- Motion respects `prefers-reduced-motion`; text stays visible without JS.
- Never call `getPointAtLength` in a loop (about 1s for our line); compute
  geometry from data. Page-load work must not block the hero reveal.
- Colours only via CSS custom properties; light and dark both WCAG AA.
  Chapters paint no background: the body colour is animated.
- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`.
- Lenis ignores runtime changes to `options.wheelMultiplier`; scale input via `scrollScale` in `src/scripts/smooth.ts`.
- Handwriting is time-driven (not scroll-driven); a chapter's headline mode is set in `lineMode` in `index.astro`.

## Boundaries
- Under about 150 lines and at most 3 files per task.
- No new or upgraded dependencies. Do not edit `LICENSE` or `.github/`.
- Never write secrets, keys or `.env` files.
- If checks fail twice, stop and report the exact error.
