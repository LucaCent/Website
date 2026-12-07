# Agent instructions

## Project
Personal portfolio site: Astro + TypeScript (strict), plain CSS with design
tokens on :root, GSAP (ScrollTrigger) and Lenis. One SVG line runs through
the page chapters and a small figure walks along it.

## Commands
- Dev server: `npx astro dev --background` (manage with `astro dev stop`,
  `astro dev status`, `astro dev logs`)
- Check: `npx astro check`
- Build: `npm run build`
Run check and build before saying a task is finished.

## Conventions
- Semantic HTML. Animations must respect `prefers-reduced-motion`.
- Colours only via CSS custom properties. Light and dark themes must both
  work with WCAG AA contrast.
- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`.
- Astro props: `const { title = "Portfolio" } = Astro.props;` after an `interface Props`. Never write `name: value` lines in frontmatter.
- Slots: style a wrapper `<div>` around a `<slot />`; classes on `<slot>` itself do nothing.

## Boundaries
- Keep changes small: under about 150 lines, at most 3 files.
- Do not add or upgrade dependencies without asking.
- Do not edit `LICENSE`, `.github/`, or `content/`.
- Never write secrets, keys or `.env` files.
- If checks still fail after two attempts, stop and report the error.

## Documentation
Astro docs: https://docs.astro.build. Check the relevant guide (routing,
components, content collections, styling) before working in those areas.