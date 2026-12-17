# Shorthand design

The look as built, from `reference/ide.html`: an app window over a moving 3D background, like a code editor at night.

## Character

Exact, quiet, technical. The chrome stays neutral; the colour goes to what matters: the skill being written, the steps ticking, and the one action that counts.

## Layout

- **Sidebar:** New skill, Search (<kbd>Ctrl</kbd> <kbd>K</kbd>), the pages, your recent skills, the quota, the account. On a phone it is a drawer.
- **Chat:** the conversation, then the job in place: each real task as a step with a timer, the files streaming in with line numbers, the choice between one skill and a workflow, and a card when something stops.
- **File panel:** opens beside the chat. One tab per file, Preview and Raw, Copy and Download.
- **Pages** (My skills, Gallery, Standards, Paper, Sign in, Review) open as pop-ups and keep their own addresses.

## Type and colour

- Geist for the interface, Geist Mono for code and figures, both bundled.
- Neutrals from `#0f1013` to `#e7e8ea`; one accent, `#4c8dff`, for the primary action, the selection and focus; green and red only for passed and failed.

## Motion

The background moves only while something runs, and sends a wave when a step finishes. Replies fade in word by word; your message lifts out of the composer; files print line by line. Reduced motion turns all of it off.

## Rules kept from the start

- Every control at least 44 px tall on touch screens.
- Visible focus, screen-reader text for everything that is drawn, keyboard use throughout.
- A strict Content Security Policy: no inline scripts or styles, fonts served from the site.
