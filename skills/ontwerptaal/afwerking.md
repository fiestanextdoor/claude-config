# Afwerking (finish)

The design language decides WHAT: which typeface, which colours, which image, which one thing.
This file decides HOW MUCH: how large, how much space, how many elements, how many words.

The rules below need no observation and are never a swap-test failure. Large type, generous space and a real photograph fit every trade; that is why they are the floor, not the idea. They hold for every language the way spelling holds for every story.

Read this file before writing code, and again before checking the result.

The numbers come from measuring apple.com, linear.app, stripe.com, vercel.com, aesop.com, teenage.engineering, rapha.cc, framer.com and Awwwards winners (October 2026; report in `~/design-skill-meting/onderzoek-highend-2026-10-05.md`). Where a number is a range, pick one value per project and keep it.

## 1. In every language

**Scale and type**

- Body is 16 to 18 px on desktop, line-height 1.45 to 1.6. Captions 12 to 13 px. Nothing in between the steps of the scale.
- The H1 at 1440 wide is 3 to 6 times the body size, so 48 to 96 px; on a phone at least 2.2 times the body. Headings from 48 px have line-height 1.0 to 1.15 and letter-spacing -0.02 to -0.05em; headings of 24 to 32 px get -0.01 to -0.02em.
- At most six text sizes on the whole page, from one scale with a fixed step between 1.2 and 1.4. Put the scale in tokens; use no loose values.
- Heading weight is 300 to 600, never 700 or heavier. Hierarchy comes from size and one step of weight, not from colour, boxes or all caps.
- At most two families (one plus a mono or serif accent) and three weights in total. No bold inside running text.
- Body columns are 60 to 68ch wide, subheads 40 to 50ch. Headings have at most three lines on desktop and `text-wrap: balance`; paragraphs have `text-wrap: pretty`. No orphan word on the last line of a heading.

**Space and structure**

- Vertical section padding is 96 to 160 px on desktop and 56 to 80 px on a phone, from a spacing scale with base 8 (8, 16, 24, 32, 48, 64, 96, 128, 160). Rhythm alternates: generous between sections, tight inside a group (8 to 24 px). Equal 24 px padding everywhere is the template look.
- One content width of 1000 to 1200 px; only images go full-bleed. Outer margin at least 5vw. At most three section grids, and never three sections in the same grid in a row.
- After a dense section (table, list, form, diagram) comes an open or image section.

**First screen**

- At most five elements: nav (counts as one), headline, one sentence of at most 25 words, at most two actions (one primary button, one text link), one image or the one thing.
- No tables, legends, footnotes, statistic rows, certificates, badges above the headline or second navigations.
- At least 30 percent of the first screen is empty: background with no text and no rule.
- One image or the one thing covers at least 40 percent of the first screen, unless the one thing is a typographic moment of at least 96 px.
- The fact the visitor came for (open until, price from, in stock) may be the headline or the one sentence. Details go to the second screen.

**Image**

- The site has photography or executed illustration. Diagrams, counters, charts and drawings of documents do not count as image.
- One treatment for all images (colour, contrast, light) and at most two aspect ratios on the site.
- A diagram appears at most once on the homepage, below the fold, and never with a caption that explains how to read it. What needs a legend is too complex for this page. A drawn illustration that carries a caption, a label or a photo brief as visible text counts as a diagram, not as an image: the brief goes in `ontwerptaal.md` or an HTML comment, never on the page.
- The delivered page never shows a placeholder, an empty tinted rectangle, or any text like "photo to come" or a brief for the photographer. Two blind juries ranked pages with placeholders last, below pages with no idea at all: an unfinished image reads as an unfinished site. The photo brief (subject, framing, light, ratio) lives in `ontwerptaal.md`, never on the page.
- Where real photos do not exist yet, the page still ships with executed imagery: an SVG or CSS-built image of the subject (the marbling of the meat, the glow of the grill, the grain of the oak) made with the same care as the typography, at the size and ratio the photo will have, so the client can swap it later without the layout changing. It must stand on its own as an image: material, light, one treatment, no outline-drawing style and no cartoon. If that cannot be done well for this subject, the first screen becomes a typographic moment (H1 at 96 px or more, or the one thing as set type) and the section images are dropped rather than faked. Rather no image than a fake image. Never stock people or Undraw-style illustration.

**Colour and buttons**

- A neutral scale of three to five tones, one text colour, exactly one accent. Black and white are tinted (#1d1d1f, #f5f5f7, #fffef2 and the like), never pure #000 or #fff except on a full-bleed black section.
- The accent covers less than 5 percent of the surface and has at most two roles: the primary action and the one thing. Not badges, not icons, not borders, not headings.
- One primary button style (height 40 to 52 px, one radius for the whole site, text at least 15 px) and one secondary form (text link or outline). At most one primary button per screen.
- One radius system per site: 0, 4 to 8 px, or pill. Never sharp, 8 px and 24 px cards on the same page.
- Shadow is a 1 px ring or absent. Soft blur shadows only on floating layers (menu, popover). No gradients unless the direction names one brand moment on one surface, with its observation.
- Borders mean something. A box around everything is no box at all; at most one kind of rule on the page.

**Copy**

- A headline has 2 to 8 words. A section intro has at most 40 words. A homepage section has at most three paragraphs. Whole homepage: aim under 600 words.
- No text that explains how to read the form. No exclamation marks, no "unlock", "seamless", "elevate", "supercharge". Headlines name the thing or the promised outcome.
- Headlines do not end in a full stop by default. A full stop is a choice for one headline, not a style for all.

**Motion and detail**

- UI transitions 150 to 320 ms, ease-out or `cubic-bezier(.4,0,.2,1)`, in one `--duration` and one `--ease` token. Never linear, never above 400 ms for UI.
- At most one orchestrated moment on load and one scroll-tied moment, on the one thing, up to 900 ms with its own easing. Nothing floats, nothing parallaxes over text, no fade-up on every paragraph. `prefers-reduced-motion` switches it all off.
- Real quotation marks, tabular figures in rows of numbers, optical alignment of headings.
- The form and the footer get the same care as the hero: fields 48 to 56 px high, label above, styled date picker, one column on a phone, footer in 12 to 14 px and one grey.

## 2. Variation: one option per row

Sameness between sites also comes from taking a little of every column. For each project choose one option per row and keep it for the whole site. The choice is the direction's; the row is fixed. Two consecutive logged projects may not share more than six of the eleven choices.

| Axis | A | B | C |
|---|---|---|---|
| Background | light (white, light grey) | dark | warm paper (ivory, bone) |
| Type character | neutral grotesk | serif or humanist | own display face with a reason |
| Heading weight | light 300 to 400 | medium 500 to 600 | heavy 600 with a reason, never 700+ |
| Scale | small and calm, H1 48 to 56 px | large, H1 64 to 96 px | viewport-bound (clamp) |
| Radius | 0 | 4 to 8 px | pill |
| Image | object on an empty field | own interface or product screenshot | photo-driven atmosphere |
| Gradient | none | one brand moment on one surface | none |
| Motion | almost none | subtle reveal 200 to 320 ms | one concept animation on the one thing |
| Text density | 30 to 300 words | 300 to 600 words | 600 plus, with clear sections |
| Copy voice | name plus two words | personal, first person | businesslike and concrete |
| Spacing | generous and slow (top of the padding range) | compact (bottom of the range) | viewport-proportional |

## 3. Checking the result

Build the first screen alone first. Screenshot it at 1440 and 390, check it with part A, fix, and only then build the rest. Check the whole page with part B, then C.

Every line is yes or no. One "no" means: fix and check again. Report the number of failures per round. Measure from computed styles where you can (`scripts/screenshot.js` reports sizes, families, weights, paddings, radii and the element count above the fold); count the rest on the screenshot.

**A. First screen (1440 x 900 and 390 x 844)**

- [ ] H1 size divided by body size is between 3 and 6 on desktop and at least 2.2 on the phone.
- [ ] At most five elements. (Count: nav, headline, sentence, each button or link, each image, each loose label.)
- [ ] No table, legend, footnote, statistic row, badge or second navigation.
- [ ] The image or the one thing covers at least 40 percent of the screen.
- [ ] At least 30 percent of the screen is empty.
- [ ] Exactly one primary button visible.
- [ ] The headline has at most three lines and no orphan word.
- [ ] The sentence under the headline has at most 25 words.
- [ ] A stranger looking for three seconds can say what this is and what the next step is.
- [ ] On the phone, headline plus button fit without scrolling, and the image is above or behind them, not three screens down.

**B. Whole page (full screenshots at both widths)**

- [ ] At most six text sizes, two families, three weights (from the measurement).
- [ ] Section padding desktop 96 to 160 px, phone 56 to 80 px.
- [ ] No three sections in the same grid in a row; after every dense section an open or image section.
- [ ] Photography or executed illustration present; at most one diagram, below the fold, without a reading instruction.
- [ ] No placeholder, no empty image box, no "photo to come" or photographer's brief anywhere on the page. Every image would survive being shown to the client as final.
- [ ] All images share one treatment and at most two aspect ratios.
- [ ] Accent on less than 5 percent of the surface, in at most two roles.
- [ ] One button style, one radius, one kind of rule, shadow as ring or absent.
- [ ] No section over three paragraphs; no headline over eight words.
- [ ] No large empty areas that are leftovers rather than pauses (text floating in a corner, columns without content).
- [ ] Form and footer as finished as the hero.
- [ ] No horizontal overflow, body contrast at least 4.5:1, visible focus, reduced motion respected.

**C. Level (after A and B)**

- [ ] Put the first screen next to the first screen of the obvious version from step 2 (describe it if you do not have it). Is this one at least as calm, as large and as finished? If not: not done.
- [ ] Put it next to apple.com or aesop.com in your mind: is there anything here they would not do? Name it and remove it, unless the one thing needs it.
- [ ] What do you still take away? Name one element. Remove it, unless you can name the observation that requires it.

## 4. How the character survives

These rules are a frame with fixed measures. The design language fills it. The same six sizes, the same 128 px of air and the same five elements look nothing alike for a ramen bar and a pallet wholesaler, because the typeface, the colour, the image and the one thing differ.

- The one thing gets the whole budget for boldness. It is the only element that may break one rule from part 1, once, with its observation recorded in `ontwerptaal.md`. Everything else is quiet.
- The one thing must work on a screenshot: large, material, in the colour and light of the subject. A stool counter becomes fourteen real stools from above, not fourteen dots with a legend. A menu card becomes a photograph or a large set page, not a tilted paper beside three paragraphs.
- The vertaaltabel decides what fills the frame: which photos (subject, framing, light), which typeface in those six sizes, which tones in the base, which colour as accent, which option in each row of part 2. A vertaaltabel row cannot lift a rule in part 1, except through the one thing.
- The fact the visitor seeks becomes the headline when it can ("Open tot 23:30", "Pallets vanaf 4,56"). Then the task and the largest element are the same thing, and nothing needs explaining next to it.
- Dense parts (price table, menu, busyness chart) are welcome on the second screen or lower, in their own dense section with an open section after it. Density is a choice per section, not the tone of the page.
- Copy keeps its own voice. The ceiling limits the amount, not the tone: one sharp sentence in the trade's own words is more particular than three paragraphs.
