# Shorthand design brief

Format from the design method in `reference/design-method/`: fix a few basics, then let the design skills decide the rest. Nothing is designed yet; this is the starting brief for the frontend phase.

## References

| Site | What to borrow |
|---|---|
| **Under10Archive** (https://under10archive.com) — *most liked* | An archive that reads like a printed programme: black and white, dense typographic blocks, a serif for reading text with a heavy grotesk for titles, timestamps and small metadata, a single bold mark (`U/10'A`). |
| **Artemii Lebedev** (https://artemiilebedev.com) — *really liked* | Small uppercase monospace interface on a full-bleed dark image; work shown as an index list (name / category / year); a live clock; hidden extras ("press ESC for effects"). |
| Collective Gallery, Bocstudio, Cactus Digitale, Core A Studios, Town, Seunghyuk Kim (siteinspire) | Secondary: look at layout and pacing only. |

**The common thread:** archive and index layouts, black and white, small monospace labels, type as the main graphic, and very little decoration. That suits Shorthand well: skills and workflows are text files, so the site can look like a well-kept archive of them.

Borrow the layout and feel; never copy their brands, text or images.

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
