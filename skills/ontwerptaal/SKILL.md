---
name: ontwerptaal
description: Derives a design language for one specific client or subject and builds from it, so the design is a translation of that subject and no two sites share a look. Runs a three-seat design panel (separate subagents on different models) that proposes and cross-examines directions, checks the cross-project design log for repeats, builds against a fixed finish floor (afwerking.md, measured on high-end sites) and records the result. For greenfield design work or the gaps a Figma file leaves open.
argument-hint: "[klant of onderwerp] [pad naar briefing of bestaande site]"
disable-model-invocation: true
---

# Ontwerptaal

Subject and sources for this run: $ARGUMENTS

A design made with this skill is a translation. The subject (this company, this neighbourhood, this product) already has a visual world: the things it handles, the places it happens, the paperwork and signage of its trade, the way its people talk. The job is to find that world and turn it into a design language, then build in that language.

Two tests hold the whole skill together. Keep them in mind at every step.

- **The trace test.** Every visual decision points back to something observed about this subject. "Warm and modern" traces to nothing, because it fits every company. A decision traces when you can finish the sentence "because here, ..." with an observation: a ferry company's departure board is why times are set large in tabular figures; the chalk a climbing gym's members have on their hands is why the white is dusty instead of clean. The kind of decision differs per subject; what stays the same is that there is a "because here".
- **The swap test.** Put a company from a different trade into the design. If it still fits, the design is not about this subject yet.

Both tests apply to choices of WHAT: typeface, colour, image subject, the one thing, structure. They do not apply to HOW WELL: scale, space, number of elements, image quality, copy length. Those are fixed by `afwerking.md` for every language, need no observation, and are never a swap-test failure. Large type, generous space and a real photograph fit every trade; that is why they are the floor, not the idea. A design that is more particular but less finished than the obvious version has failed, and that is the usual way this skill fails.

Sameness between sites comes from four places: deciding before looking at the subject, a single author falling back on habits, having no memory of earlier work, and taking a little of every option instead of one. The steps below answer the first three with a dossier, a panel and a log; the variation table in `afwerking.md` answers the fourth.

Talk to the user in Dutch. Follow the user's own stack and writing rules for everything you build.

**When nobody is there to answer** (a headless run, or the user said to go ahead alone): never stop to ask. Make the call yourself, and collect every assumption and every choice that was the user's to make under "Aannames" in the design language document.

## 0. What is already decided

Look for what exists before anything else: a Figma file or style guide the user names, tokens or a theme already in the project, a logo.

- **A design exists.** It wins. Do not run the panel on things the design already answers. Use this skill only for what the design leaves open (states, breakpoints, pages that were never drawn), and answer those in the language the design already speaks: reuse its tokens, extend its logic, add nothing new. Write a short dossier (step 1), skip steps 2 to 5, write the design language document from the existing design, and log the row with source "Figma".
- **Only a logo or a house colour exists.** Those are givens. Put them in the dossier as fixed facts the panel must work with, and run every step.
- **Nothing exists.** Run every step.

An existing site is a source in every case: its photos, logo, colours, texts and the words it uses go into the dossier as observations. Its design is a different matter, and needs one answer from the user before the panel starts: is the old look something to keep and improve (then it is a given, like a logo), or is it part of the reason for the new site (then it goes on the taken list, so nobody proposes it again)? When nobody is there, treat it as the reason for the new site and say so under "Aannames".

The skill must also work with nothing: a name and a few lines of briefing. Then the dossier is built from what you know of the trade and the place, and it says so. Thin material is a reason to be more careful about the obvious, not a reason to stop.

Say which case applies before continuing.

## 1. The dossier

Collect observations about the subject. Sources, in this order: the briefing, the client's existing site and photos (open them, do not guess), the logo and printed matter, and what you know about the trade.

Write at least fourteen numbered observations, spread over these seven kinds:

1. **Things.** Materials, tools, products, their surfaces and colours as they really are.
2. **Places.** Where the work or the visit happens; light, scale, noise.
3. **People.** Who comes, in what state of mind, on what device, with how much time.
4. **Trade graphics.** The forms, labels, signs, packaging, tickets, maps or manuals this trade already produces.
5. **Tempo.** Is the thing fast or slow, a routine or an occasion, loud or hushed.
6. **Words.** Terms the people in this world use, which an outsider would not.
7. **Feeling.** What it is like to be there or to have the thing: what a visitor remembers afterwards, and what the briefing says the page should make people feel. Describe it through what causes it (the light, the quiet, the heat of the grill), not as a mood word.

An observation names something you could photograph or quote. Drop any line that is only an adjective. At least three observations describe a photograph that should exist: subject, framing, light. If the client has photos, open them and describe the best three in words, because the seats will not see them. Prefer what is particular to this client over what is true of the whole trade: two container dealers share a trade, and should still not share a design. If the material is too thin for fourteen, ask the user for photos or the old site; when nobody is there, continue with what you have and say so under "Aannames".

## 2. The log

Read the design log: `~/JKC Team Vault/Context/design-log.md` (if the vault is missing, `~/.claude/design-log.md`; create the file with the header from `panel.md` when it does not exist).

Take the last fifteen rows with source "bedacht" and status "gebouwd" or "voorgesteld". List what they used: typeface and its genre, background tone with accent hue, layout idea, signature element, and which seat won. That is the taken list. Rows from Figma were the client's choice and do not count; rejected rows do not count either, except that a direction this same client rejected is not proposed to them again.

Then name the obvious. Write down, in four lines, the design that comes out when nobody thinks about this subject: the typeface everyone reaches for with a subject like this, the expected palette, the expected opening image or headline idea, the expected page structure. It is the first thing that came to your own mind while reading the dossier, and it will be the first thing in every seat's mind too. Add those four lines to the taken list. They are why two companies in the same trade end up with the same site, and no log can catch them on a first project.

Add the skill's own habits, listed in `panel.md` under "Eigen gewoontes". Work made with this skill drifts toward a look of its own, and ten sites that are each "about their subject" in the same manner are one house style. Treat those habits like any other taken choice.

Add to the taken list the template chrome that the `frontend-design` skill describes (eyebrow labels, an accent word in a headline, middle-dot meta strings, mono labels, arrows on buttons, the SaaS card kit) and the anti-patterns in `afwerking.md`. Its palettes (cream with a serif, dark with one accent) stay available: a palette is judged by its observation, not banned for being common.

Also read the last two logged rows' choices in the variation table of `afwerking.md` (part 2). The new project may share at most six of the eleven with each of them.

## 3. The panel proposes

Three seats each propose one direction from the same dossier. Each is a separate general-purpose subagent; start all three in one message so they run in parallel, and show none of them another's work. The seats get only the prompt: tell them not to load skills and not to read files, so they reason from the dossier and nothing else.

- **Materiaal.** Starts from things and places. Colour, texture and weight come from what the subject is physically made of.
- **Gebruik.** Starts from people and tempo. Structure, density and interaction come from what the visitor is doing at that moment.
- **Sfeer.** Starts from feeling and places. Works like an art director briefing a photographer: what is in the frame, what light, what is left out. Image and space carry the page; type and colour serve the image.
- **Vakbeeld.** Starts from trade graphics and words. Borrows one visual habit of the trade for one element only: the one thing, or one section below the first screen. Never the page frame, never the whole first screen, never the images.

Four seats, three per run. Sfeer always sits. Of the other three, the seat that won most often in the last five logged rows sits out; Vakbeeld sits out at least every other run. Say which three sit.

Give the three seats three different models (opus, sonnet, fable), because models differ in their habits and that difference is the point. Rotate which seat gets which model: look at the last log row and shift by one.

Send each seat the prompt in `panel.md` (section "Voorstel") with the dossier and the taken list filled in. Each returns one direction card with the same fixed parts, so the cards can be compared.

If you have no way to start subagents, write the three cards yourself, one at a time, finishing each before starting the next, and say in your report that the panel was a single author.

## 4. The panel cross-examines

For each seat, start a fresh subagent on the same model that seat had, with the prompt in `panel.md` (section "Kruisverhoor"): its own card plus the other two. Each seat names the choice it would cut from each other card and the observation that proves it wrong, points at every choice that fails the swap test or repeats the taken list, and then revises its own card. One round; more rounds make the cards drift toward each other.

The reason for this step: an author does not see their own defaults. Someone arguing for a different direction does.

## 5. Decide

Choose one card as the spine. Do not blend the three: an average of three directions is the generic look this skill exists to avoid. You may take one element from another card when that element has its own observation behind it.

When two cards are equally strong, prefer the seat that has not won the last two logged projects, so the house does not grow a habit of its own. A card that dresses the page as a document, label or object from the trade loses a tie. So does a card whose first screen needs more than five elements.

Show the user the three revised cards in short form, your choice, and the strongest objection against it that came out of step 4. The choice is theirs. When nobody is there, choose and record the reason.

Append the log row now with status "voorgesteld" (format in `panel.md`), so the direction is on record even if the session ends before the build.

## 6. The design language document

Write `ontwerptaal.md` in the project root (for a WordPress site: the child theme folder). It is what keeps later pages in the same language, and what the next person reads before adding a block.

- **Vertaaltabel.** One row per decision: the observation number and text, and what it became. This is the trace test on paper. A decision with an empty left column goes.
- **Tokens.** Colours with roles and origin, type roles, spacing and radius logic, in the project's own format. The type scale as six named sizes; the spacing scale; one radius; one duration and one easing.
- **Hiërarchie en leegte.** The first screen as a list of at most five elements, largest first, with the H1 size in px at 1440 and at 390, the body size, and how much of the screen stays empty. Per section: dense or open, and which of at most three grids. The eleven choices from the variation table in `afwerking.md`, one per row.
- **Regels.** Five to eight sentences of the form "in deze taal is X altijd Y" or "komt Z niet voor". Include what is deliberately absent.
- **Het ene ding.** The signature element from the card, and where it may and may not appear. If the card has none, write "geen" and say what carries the page instead.
- **Beeld.** Photography or executed illustration, never none. For the first screen and each open section: subject, framing, light, aspect ratio, and the observation it comes from. One treatment for all images. Where the real photos do not exist yet, write the brief for each photo here, and say what executed image (SVG or CSS, of what, in what light) stands in its place on the page until the client delivers. The page itself never shows a placeholder or a brief; see `afwerking.md`.
- **Beweging.** What moves, tied to a reason from the dossier, or nothing.
- **Aannames.** Everything decided without the user.

## 7. Build

Build in the project's own stack, with the build skill that project uses where there is one.

Read `afwerking.md` before writing code. Its numbers are the floor for type, space, image, colour, buttons, copy and motion; `ontwerptaal.md` decides what fills them. Use `frontend-design` only for its writing guidance and accessibility floor; skip its planning pass, do not redesign what the panel decided.

Build the first screen alone first. Screenshot it at 1440 and 390 with `scripts/screenshot.js`, run part A of the afwerking check, fix, and only then build the rest.

The images get as much build time as the type. When there are no client photos, the executed images (SVG or CSS) are the hardest part of the page and the first thing a jury sees; build them with material and light, at full size, and never ship a box, a grey rectangle or a "photo to come" line in their place.

A vertaaltabel row may use a look from the taken list when its observation demands it: stencilled capitals or numbered steps from the trade's own graphics are a choice with a reason, not a default. It may not break a rule in `afwerking.md`; only the one thing may, once, recorded under "Aannames" in `ontwerptaal.md`.

## 8. Check the result

Look at what was built, not only at the code. Run `node ~/.claude/skills/ontwerptaal/scripts/screenshot.js <file-or-url> <out-dir>`: it saves the first screen and the whole page at desktop and phone width, reports horizontal overflow, and prints the measurements the afwerking check needs (sizes, families, weights, radii, paddings, elements above the fold, media share). Read the four images and the numbers. If the script cannot run, use whatever browser tool the session has, and say so when there is none.

- The job comes first. Go through what the briefing says the visitor must be able to do, and check that each thing is at least as easy here as on the obvious version of this page: the one fact they came for is in the headline or the one sentence of the first screen, and the rest is one scroll away. Trade codes and in-jokes are explained where an outsider meets them, without legends or reading instructions. A design that is more particular but harder to use is a worse design.
- The feeling. If the briefing asks the page to make people feel something, check that a visitor would feel it from the images, colour and space before reading a word. A page that explains the subject accurately but reads like a specification has failed this, however well it passes the trace test.
- Length. Each section says its thing once. If the page is much longer than the content asks for, or blocks repeat each other with different numbers, cut.
- Finish. Run the full check in `afwerking.md` (parts A, B and C) on the screenshots and the measurements, and report the number of failures per round. The page is done at zero. Measure sizes and paddings from the script's output; count elements on the screenshot. The idea took most of the effort so far; the page is judged on the whole, against the level of the obvious version and of the sites `afwerking.md` was measured on.
- Run the swap test on the finished page and name what would give the subject away to someone who sees the page without its text.
- Walk the vertaaltabel: is each decision visible on the page?
- Compare with the taken list from step 2. A repeat is allowed only when an observation demands it, and then it is reported to the user or noted under "Aannames".

Fix what fails before reporting.

## 9. Record

Update the log row from step 5: status "gebouwd", and correct any column the build changed. If the client later rejects the direction, set the status to "afgewezen" instead of deleting the row.
