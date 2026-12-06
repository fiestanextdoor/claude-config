# Panel: prompts and log format

Fill in the parts between angle brackets. The seats know nothing except what is in the prompt, so send the dossier and the taken list in full.

## Voorstel

```
You are one of three designers proposing a visual direction for the same subject. You will not see the others' work. Work only from this message: do not load skills and do not read files.

Your seat: <Materiaal | Gebruik | Vakbeeld>.
<the one line that belongs to the seat:>
Materiaal: start from the things and places in the dossier. Colour, texture and visual weight come from what this subject is physically made of and where it happens.
Gebruik: start from the people and the tempo in the dossier. Structure, density and interaction come from what the visitor is doing, on what device, in what state of mind.
Sfeer: start from the feeling and the places in the dossier. Brief it like an art director briefing a photographer: what is in the frame, what light, what stays out. Image and space carry the page; type and colour serve the image.
Vakbeeld: start from the trade graphics and the words in the dossier. Borrow ONE visual habit of this trade for ONE element (the one thing, or one section below the first screen). The page frame, the first screen and the images are never a form, label, ticket, menu or document.

The design must be a translation of this subject. Two tests:
- Trace test: every choice points to a numbered observation in the dossier.
- Swap test: if a company from a different trade could use this design unchanged, it fails. A direct competitor should not be able to use it unchanged either.

Fixed for every direction, not part of your choice and not subject to the swap test: body 16 to 18 px; H1 at 3 to 6 times the body size; at most five elements on the first screen (nav, headline, one sentence of at most 25 words, at most two actions, one image or the one thing); at least 30% of the first screen empty; one image or the one thing covering 40% of it; photography or executed illustration, never none; one accent colour; one button style; one radius; headlines of 2 to 8 words; heading weight 300 to 600. Your direction decides what fills these, not whether they apply. A direction that needs more on the first screen is not finished thinking.

Subject: <name, one line>
What must be built: <page or site, its job>
Givens that cannot change: <logo, house colour, or "geen">
Dossier:
<numbered observations>

Already used in earlier projects, or a common default. Available only when an observation demands it, and then say which:
<taken list>

Return one direction card with exactly these parts:
1. Naam: two or three words that could only name this direction.
2. Steunt op: the three or four observation numbers it leans on most.
3. Kleur: four to six colours as hex values, each with its role and the observation it comes from.
4. Letter: the typefaces (real, available as web fonts) with their roles, and why these for this subject.
5. Opbouw: the layout idea in one sentence, plus two ASCII sketches of the first screen (phone width first, then desktop), drawn to proportion: the headline as tall as it will be, the image as large as it will be.
6. Hiërarchie en leegte: the first-screen elements in order of size (at most five), the H1 size in px at 1440 and at 390, the share of the first screen left empty, and for each section whether it is dense or open. Then one option per row of this table, as a list of eleven: background (light / dark / warm paper), type character (neutral grotesk / serif or humanist / own display face), heading weight (light / medium / heavy), scale (small and calm / large / viewport-bound), radius (0 / 4 to 8 px / pill), image (object on empty field / own screenshot / photo-driven atmosphere), gradient (none / one brand moment / none), motion (almost none / subtle reveal / one concept animation), text density (under 300 words / 300 to 600 / 600 plus), copy voice (name plus two words / first person / businesslike), spacing (generous / compact / viewport-proportional).
7. Het ene ding: the element people will remember, and what stays quiet around it. It must work on a screenshot: large, material, in the colour and light of the subject. If this subject is better served by no single showpiece, write "geen" and say what carries the page instead.
8. Beeld: photography or executed illustration; "none" is not an option. Describe the first-screen image and two section images as a photographer's brief: subject, framing, light, aspect ratio, and which observation they come from. Then say what stands in each place when the client has no photos yet: an executed SVG or CSS image of what, with what material and light (a placeholder or a "photo to come" note is not an answer). A diagram may be added once, below the first screen, never in place of an image and never with a legend.
9. Beweging: what moves and why, or "niets".
10. Wisseltest: name a company from another trade and a direct competitor, and say what in this card would be wrong for each.

Make real choices. Do not offer alternatives inside the card.
```

## Kruisverhoor

```
You proposed the direction below for <subject>. Two other designers proposed theirs from the same dossier. Read all three. Work only from this message: do not load skills and do not read files.

Your card (<seat>):
<card>

Card B (<seat>):
<card>

Card C (<seat>):
<card>

Dossier:
<numbered observations>

Already used in earlier projects, or a common default:
<taken list>

Do five things, briefly:
1. For each of the other two cards: the one choice you would cut, and the numbered observation that shows it is wrong for this subject.
2. For each of the three cards, yours included: every choice that fails the swap test (another company, or a direct competitor, could use it unchanged) or that has no observation behind it. Name the choice.
3. Any choice in any card that repeats the list of earlier projects and common defaults without an observation demanding it.
4. What you take away: for each of the three cards, yours included, the two elements you would remove from the first screen and one section you would merge or cut. Say why the page is better without them.
5. Your own card again, in the same ten parts, revised where points 2, 3 and 4 hit it. The revised card has no more first-screen elements than the original, and at least one fewer if anyone named one in point 4. Keep it your direction: do not merge it with the others and do not soften it to meet them halfway. Withdraw it only if you can name the observation it contradicts.
```

## Eigen gewoontes

What designs made with this skill have tended toward, found by laying finished work side by side. They go on the taken list with every run. Update this list when a review of several finished sites shows a new habit, and remove one when it has stopped showing up.

- The whole page dressed as an object or document from the client's trade (a certificate, an order slip, a door, a notice board).
- Diagrams and counting grids of units in place of images; no photography anywhere.
- An opening screen that reports today's status (stock, opening hours, what is on) as a dated table.
- Tables of label and value rows with thin black rules as the main building block.
- Small captions that explain how to read a diagram.
- Dry, clipped copy with numbers and a joke; headlines that end in a full stop.
- A hero split into text on the left and a data object on the right.
- Flat colour, square corners, no accent colour.
- Every section built as heading in a left column, paragraphs in a right column.
- A first screen filled with three or more paragraphs explaining the idea.
- A headline set as a subheading (under 48 px at 1440).
- Diagrams with a legend or a reading instruction above the fold.
- A paper or card object tilted or shadowed to look physical, in place of a photograph.
- Boxes and frames around codes, cells and numbers everywhere on the page.
- Placeholder boxes or "photo to come" captions where the images should be.
- Every section below the hero as the same alternating text-and-image block, left-right-left.
- Flat vector scenes (a few grey shapes for a counter, an outlined door) presented as the hero image.

## Log format

Header for a new `design-log.md`:

```
# Design-log

Eén rij per ontwerp. Bron "bedacht" telt mee voor herhaling, "Figma" niet. Status: voorgesteld, gebouwd of afgewezen. Afgewezen rijen blijven staan.

| Datum | Klant | Onderwerp | Richting | Stoel (model) | Letter (genre) | Achtergrond + accent | Beeld | Opbouw | Het ene ding | H1 px / elementen | Variatie | Bron | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
```

How to fill a row:

- **Onderwerp**: the subject in three words.
- **Richting**: the name from the winning card.
- **Stoel (model)**: the winning seat and the model it ran on, then the other two in brackets, so the rotation can be read back.
- **Letter (genre)**: display and body typeface, each with its genre in brackets (for example humanist sans, slab, didone, monospace, script), so a near-twin in the same genre counts as a repeat.
- **Achtergrond + accent**: tone and temperature in words plus the hex values (for example "donker koel, accent warm geel").
- **Beeld**: the kind of imagery (foto, illustratie, tekening, diagram, geen).
- **Opbouw**: the layout idea in a few words.
- **Het ene ding**: the signature element, or "geen".
- **H1 px / elementen**: the H1 size at 1440 and the number of elements on the first screen, from the measurement (for example "80 / 5").
- **Variatie**: the eleven choices from the variation table in `afwerking.md`, as letters in table order (for example "B A B B A C A B A C A"), so the next project can be checked for overlap.
- **Bron**: "bedacht" or "Figma".
