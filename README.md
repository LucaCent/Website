# Website

This is a personal portfolio site built with Astro, GSAP, and Lenis. It features an SVG journey line with handwriting that animates as you scroll. The site is live at [https://lucacent.github.io/Website/](https://lucacent.github.io/Website/).

## Development Scripts

- Start dev server: `npm run dev`
- Build for production: `npm run build`
- Check for errors: `npx astro check`
- Run smoke tests: `npm run smoke`

## How It Is Built

- **Journey Line Animation**: `src/scripts/journey-line.ts`
- **Scroll Handling**: `src/scripts/scroll.ts`
- **Smooth Scrolling**: `src/scripts/smooth.ts`
- **Handwriting Data**: `src/data/phrases.json`
- **Handwriting Generation**: `scripts/make-handwriting.mjs`

## Third-Party Notices

- **Font License**: The handwriting paths are generated from the "EMS Allure" font, which is a derivative of "Allura" by Rob Leuschke, TypeSETit. The font is licensed under the SIL Open Font License, Version 1.1. For more details, see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Agent Instructions

For more information on how to work on this project, see [AGENTS.md](AGENTS.md).
