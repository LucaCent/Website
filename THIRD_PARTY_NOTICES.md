# Third-party notices

## Handwriting paths (`src/data/handwriting.json`)

The pen strokes the journey line "writes" are generated from the single-line font
**EMS Allure**:

- EMS Allure by Sheldon B. Michaels; SVG font conversion by Windell H. Oskay
  (Evil Mad Scientist Laboratories), distributed in the `hersheytext` npm package (MIT).
- A derivative of **Allura** by Rob Leuschke, TypeSETit (https://www.typesetit.com).
- Licensed under the SIL Open Font License, Version 1.1: https://openfontlicense.org

Only the outlines of the phrases in `src/data/phrases.json` are included, as path data,
not the font itself. Regenerate with `node scripts/make-handwriting.mjs`.
