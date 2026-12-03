## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)


# Agent instructions

## Project
Personal portfolio site: Astro + TypeScript (strict), plain CSS with design
tokens on :root, GSAP (ScrollTrigger) and Lenis. One SVG line runs through
the page chapters and a small figure walks along it.

## Commands
- Dev: `npm run dev`
- Check: `npx astro check`
- Build: `npm run build`
Run check and build before saying a task is finished.

## Conventions
- Semantic HTML. Animations must respect `prefers-reduced-motion`.
- Colours only via CSS custom properties. Light and dark themes must both
  work with WCAG AA contrast.
- Conventional commits: `feat:`, `fix:`, `docs:`, `chore:`.

## Boundaries
- Keep changes small: under about 150 lines, at most 3 files.
- Do not add or upgrade dependencies without asking.
- Do not edit `LICENSE`, `.github/`, or `content/`.
- Never write secrets, keys or `.env` files.
- If checks still fail after two attempts, stop and report the error.