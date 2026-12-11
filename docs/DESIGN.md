# Shorthand design brief

Format from the design method in `reference/design-method/`: fix a few basics, then let the design skills decide the rest. Nothing is designed yet; this is the starting brief for the frontend phase.

## References

Studied on 2026-12-10 in a browser at 1440 × 900. Screenshots are in `docs/reference/sites/`, kept local only (they're other people's work).

### Under10Archive (under10archive.com): *most liked*

- **Layout:** the screen is split in two. The left half is black, with the project text set very large (about 38 px). The right half is paper white, with the event set like a printed programme.
- **Type:** two fonts and nothing else. HAL Colant, a book serif, for reading. ABC Bingo, a heavy condensed grotesk, for names and the countdown. The fonts are credited in tiny type at the bottom.
- **Details:** a live countdown (`47d 20h 45' 08"`), and three plain links pinned to the bottom (Email, Subscribe, Instagram). The page never scrolls: everything fits in one screen.
- **For Shorthand:**
  - **The split** fits the Create screen: your conversation on the black side, the file being written on the white side, like a printed page.
  - **The countdown** fits our quota: "next skill in 14h 02' 11"".

### Artemii Lebedev (artemiilebedev.com): *really liked*

- **It already uses Fragment Mono,** our chosen font. That confirms the choice, and it also means we must not copy the rest of his look.
- **Type:** everything is set small, about 11 px, uppercase, with slightly tight letter spacing.
- **Navigation:** a white panel floats on a full-screen dark video. The current page is marked with a small ▸.
- **Work:** shown as an index list, with name / category / year in three columns.
- **Details:**
  - a live clock with the time zone;
  - the tagline scrambles and then resolves into words (`WHEREZLNUAFTT…` → "where ideas take form.");
  - a hidden extra: "Press ESC for effects".
- **For Shorthand:**
  - **The index list** fits My skills: name / single or workflow / date.
  - **The scramble-to-text effect** suits a product that writes text: use it once, for the headline.

### The six secondary references (layout and pacing only)

| Site | What it does | Use it? |
|---|---|---|
| **Collective Gallery** | One loud red-coral colour, a huge grotesk wordmark, and plain tables with thin rules (opening hours). | **Yes:** thin-ruled tables for quotas and the admin lists. One flat accent colour. |
| **Boc.Studio** | An orange band runs across a full-screen photo, with tiny coordinates beside the wordmark. | A little: tiny metadata beside the name. The band is too loud for us. |
| **Cactus Digitale** | A floating mosaic of product photos. *The live site loaded blank in the browser, so this is from siteinspire's screenshot.* | **No:** we have no images. |
| **Core-A Studios** | Dark, with a curved menu and a clock with a red "live" dot in the corner. | **Yes:** the red dot as the "writing now" sign during a run. |
| **Town** | An AI assistant, the same kind of product as ours. Its look is the standard one: soft beige, serif headline, rounded pills, a product mock-up. | **As a warning:** this is the generic AI-product look we should *not* end up with. |
| **Seunghyuk Kim** | Grey paper, skills drawn as lines radiating from one black square, with small uppercase labels. | **Yes:** a workflow drawn as steps from a centre, for the workflow plan view. |

### What the references agree on

1. **Type is the image:** no illustrations, no stock photos, no icons where a word works.
2. **Small uppercase metadata:** times, counts and categories in a mono or grotesk at 11–12 px.
3. **Index lists and thin rules,** not cards with shadows.
4. **One signal colour at most:** Collective's coral, Boc's orange, Core-A's red dot.
5. **One live detail:** a clock, a countdown or a scramble. It makes a static page feel awake.

## Proposed direction (for your approval)

- **Two surfaces:** black for the interface, paper white for the files Shorthand writes. Every skill is shown as a printed sheet.
- **Fragment Mono for everything,** in two sizes: small uppercase labels and large set headlines. There's no second font unless the Phase 9 research page needs a serif.
- **Accent:** one red-orange, used only for live things: the "writing now" dot, the current task, and the main button.
- **Live details:** the quota countdown and the scramble on the home headline, and nothing else.
- **Lists:** My skills and the admin pages as index lists with thin rules.
- **To avoid:** Town's look (rounded pills, soft gradients, product mock-ups), and copying Lebedev's panel or video background.

## Font

**Fragment Mono** (Wei Huang), found on the siteinspire monospaced list.

- **Why:** a monospace drawn with Helvetica-like shapes, so it reads cleaner than a typewriter mono. It fits Lebedev's small uppercase interface and looks natural next to the code and YAML we show. It's rare: only 7 sites in siteinspire's list use it, against 20 for IBM Plex Mono.
- **Use:** interface labels, navigation, metadata, the task list and code blocks; also headlines when set large.
- **Licence:** believed free (SIL Open Font License, on Google Fonts). Confirm before shipping.
- **Body text:** the design skill may pair it with a serif for long reading text (as in Under10Archive), if the standards page or research paper needs it.

Alternative if we want something louder: **Departure Mono** (Helena Zhang), a pixel-style monospace used by only 3 sites in the list. It's more retro, and better for one signature element than for a whole site.

## The basics (fixed)

- Black and white first, with at most one accent colour, chosen in the design phase.
- Dark theme by default (the `/frontend-ui-dark-ts` skill), with a light theme option.
- Readable sizes, 44 px tap targets and good contrast in both themes.
- Motion is rare and restrained, and respects reduced-motion settings.
- Generated skill text is always shown escaped (XSS-safe).

## Everything else

Layout, components, spacing scale, motion and the accent colour are the design skills' choice, from this brief and the references.

Skills to use: `/frontend-design:frontend-design`, `/frontend-ui-dark-ts`, `/frontend-developer`, `/frontend-mobile-security-xss-scan`, `/unslop:unslop`.
