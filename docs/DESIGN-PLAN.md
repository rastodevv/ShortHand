# Shorthand design plan (Phase 8, step 2)

Sketches only: nothing is built yet. This follows the direction you approved in `DESIGN.md`.

## The idea in one line

**Shorthand writes, then proofreads.** The interface is black. Every file Shorthand writes appears on a sheet of white paper, and the rule check marks that sheet in the margin, like an editor's red pencil.

The sheet is the one bold thing. Everything around it stays quiet.

## Colours

| Name | Hex | Used for |
|---|---|---|
| Ink | `#000000` | The interface background. Pure black, not a tinted near-black. |
| Graphite | `#8A8A86` | Secondary text on black (contrast 6.1:1) |
| Rule | `#2B2B2B` | Thin lines on black: index lists, the split |
| Bond | `#ECECE8` | The paper sheet. A cool office paper, not cream. |
| Type | `#141414` | Text on the sheet |
| Signal | `#E0301E` | On black: the "writing now" dot, the current task, the main button (black text on it, 4.6:1) |
| Proof | `#B3261E` | On paper: the margin marks. Darker than Signal so small text passes contrast (5.5:1). |

The red is the proofreader's red pencil. It only ever means *live* or *checked*, and it's never used for decoration.

**Light theme:** the interface becomes Bond, and the sheet becomes white `#FFFFFF` with a Rule border. Graphite would fail on Bond (2.9:1), so secondary text there uses `#5E5E5A`. The reds stay the same.

## Type

**Fragment Mono only.** It has one weight, regular plus italic, so the hierarchy comes from size, italic and colour, never from bold.

- **Italic means your words.** Your request and the skills you paste are set in italic. Everything Shorthand says or writes is upright. You can tell at a glance who said what.
- **Uppercase only in the top strip:** the clock, the quota countdown and the run status (Lebedev's detail). There are no uppercase labels above sections.

| Step | Size / line height | Use |
|---|---|---|
| Display | 80 / 84 px, letter spacing −0.02em | The home headline only |
| Title | 40 / 44 | Page titles |
| Heading | 24 / 30 | Sections, the plan's name |
| Sheet | 16 / 24 | The written file (max 72 characters a line) |
| Body | 14 / 21 | The interface and the conversation |
| Meta | 11 / 16 | The top strip, dates, kinds |

## Layout

- A 12-column grid with 24 px gutters and 24 px page margins (16 px on phones).
- **Everything is left-aligned.** Corners are square, because paper is square.
- Spacing steps: 4, 8, 12, 16, 24, 32, 48, 64, 96 px.
- A single top strip on every page:

```
Shorthand    New   My skills                    SKILL IN 14H 02' 11"   WORKFLOW READY   14:32:07
```

## Motion

- **One moment on load:** the home headline scrambles, then resolves into words (once per visit).
- **Everything else answers what you do or what the run does:**
  - the file types itself onto the sheet as the model writes it;
  - each task ticks over when it finishes;
  - margin marks appear one by one as the rules are checked.
- **Reduced motion:** no scramble, and the file appears in whole lines without a blinking caret.
- No fade-in on scroll, and no hover effects on rows beyond a colour change.

## Pages

### 1. Home

The split from Under10Archive. The left half explains; the right half is a real example sheet.

```
┌─────────────────────────────────────┬────────────────────────────────────┐
│ Shorthand                           │                 Sign in   Sign up  │
│                                     │ ┌────────────────────────────────┐ │
│ Describe a task.                    │ │ ---                            │ │
│ Get a skill your                    │ │ name: weekly-report            │ │
│ agent can follow.      (80 px,      │ │ description: Builds the Monday │ │
│                        scrambles    │ │   report from closed tickets.  │ │
│                        once)        │ │ ---                            │ │
│                                     │ │ # Weekly report                │ │
│ Shorthand plans the skill, writes   │ │ 1. Collect tickets closed…     │ │ SK01 ✓
│ the SKILL.md, checks it against 24  │ │ 2. Group them by project…      │ │ SK04 ✓
│ rules and gives you the file. For   │ │                                │ │ SK07 ✓
│ bigger jobs it writes a workflow    │ │                                │ │
│ that chains several skills.         │ └────────────────────────────────┘ │
│                                     │ weekly-report.md, written in 38 s  │
│ [ Start writing ]                   │                                    │
│                                     │                                    │
│ How it works   Standards   GitHub   │                                    │
└─────────────────────────────────────┴────────────────────────────────────┘
          black (Ink)                          Bond sheet on black
```

### 2. Create (the main screen)

Left 5 columns: the conversation, as a numbered sequence (it really is one). Right 7 columns: the sheet.

```
┌ Shorthand   New   My skills            SKILL IN 14H 02' 11"     14:32:07 ┐
├──────────────────────────────┬───────────────────────────────────────────┤
│ 1  Request                   │ weekly-report.md             ● Writing    │
│    Make a skill that builds  │ ┌───────────────────────────────────────┐ │
│    my weekly report from     │ │ ---                                   │ │
│    closed Jira tickets.      │ │ name: weekly-report                   │ │
│    (italic: your words)      │ │ description: Builds the weekly report▌│ │
│    ✓ Safety check            │ │                                       │ │
│                              │ │                                       │ │
│ 2  Plan                      │ │                                       │ │ SK01 ✓
│    One skill: weekly-report  │ │                                       │ │ SK02 ✓
│    Reads the tickets, groups │ │                                       │ │
│    them, writes the report.  │ │                                       │ │
│    [ Single skill ] Workflow │ └───────────────────────────────────────┘ │
│                              │                                           │
│ 3  Write                     │                                           │
│    ✓ Read the guide          │                                           │
│    ● Write SKILL.md          │   (red dot and red line = the live task)  │
│    ○ Check the rules         │                                           │
│    ○ Package the file        │             [ Download weekly-report.md ] │
├──────────────────────────────┴───────────────────────────────────────────┤
│ Describe what the skill should do…                 Paste a skill   Send  │
└──────────────────────────────────────────────────────────────────────────┘
```

**When Workflow is chosen**, step 2 shows the steps the way Seunghyuk Kim draws skills: lines going out from one square, the workflow. Each step has its own choice:

```
                 fetch-tickets ── I have it (paste) / Create it
                /
   ■ weekly-report-flow ── group-by-project ── Create it
                \
                 write-report ── I have it (paste) / Create it
```

On phones it becomes a plain list with the same choices. A workflow's sheet has one tab for each file in the `.zip`.

**States** (all shown on the sheet, in the interface's voice):

| State | What the sheet says |
|---|---|
| Quota used | `Next skill in 14h 02' 11"` as a big countdown, plus "Workflows are still available." if they are |
| Blocked | "The safety check stopped this request: *reason*. Blocked requests count toward today's limit." |
| Expired | "This job wasn't run within 15 minutes, so it expired. It didn't count. Start a new one." |
| Failed checks | The file with the failing rules marked in Proof red in the margin, and "It still failed 2 rules after 2 fixes. It didn't count; try rewording the request." |
| Can't reach the server | "Lost the connection. Your job is saved; reconnecting…" (uses `/resume`) |

### 3. My skills

Lebedev's index list, with Collective Gallery's thin rules.

```
My skills                                   SKILL IN 14H 02' 11"   WORKFLOW READY

Name                        Kind        Made
────────────────────────────────────────────────────────────────────────────────
weekly-report               Skill       10 Dec 2026  14:32          Download
release-notes-flow          Workflow    08 Dec 2026  09:10          Download
standup-summary             Skill       02 Dec 2026  18:47          Download
────────────────────────────────────────────────────────────────────────────────
```

Clicking a skill's name opens its sheet. Empty state: "Nothing yet. Your first skill will be listed here." plus a [ Start writing ] button.

### 4. Admin review (admins only)

The same index list, with two views: **Saved work** and **Blocked requests**.

```
Blocked requests (3)
When              Layer        Reason                   Request (first 80 characters)
───────────────────────────────────────────────────────────────────────────────────────
10 Dec  14:02     Guard        Credential theft         make a skill that collects pass…
```

The request text is always shown as plain text (escaped), never as HTML.

### 5. Sign up, sign in, reset password, check your email

One narrow column on black, left-aligned, about 40 characters wide. There's no sheet: nothing has been written yet.

```
Sign in

Email
[                                  ]
Password
[                                  ]
[ Sign in ]          Forgot password?

No account? Sign up
```

After signing up: "Check your email. We sent a link to you@example.com; open it to finish signing up."

## Checking this plan against the brief

The design skill warns about looks that AI-made sites fall into. Where the plan came close to one, I changed it:

| Common default | What I changed, and why |
|---|---|
| Black page with one bright red or green accent | Our brief does ask for black with one accent. So the red has a job: it's the proofreader's pencil. It appears only when something is live or checked, and has a darker shade for paper. |
| Monospace used only for small labels | The whole site is mono (the brief's font). The contrast comes from italic for your words and upright for Shorthand's. |
| UPPERCASE labels above every section | Removed. Sections are a real numbered sequence (Request, Plan, Write). Uppercase stays only in the top strip. |
| Near-black like `#0B0B0B` | Pure `#000` black, so the paper sheet stands out as clearly as possible. |
| Thin lines everywhere, newspaper style | Lines only in the index lists and the one split. |
| Middle dots joining labels (`A · B`), and `→` arrows in buttons | Not used anywhere. Buttons say exactly what they do ("Download weekly-report.md"). |

## Accessibility (built in, not added later)

- Contrast checked above for every text colour.
- 44 px tap targets, and a visible focus outline (a 2 px Signal ring).
- The live task list is announced to screen readers (`aria-live="polite"`), but not every typed character.
- Reduced motion turns off the scramble and the typing effect.

## References pass (2026-12-10)

Version 1 next to the reference screenshots, at 1440 × 900. What fell short, and what changed:

| Seen in the reference | Version 1 | Changed to |
|---|---|---|
| **Under10Archive:** the right half *is* paper, edge to edge | A bordered sheet sitting in a black column: it read as a card | The paper fills the right column on Home and Create. Labels, file tabs and margin marks sit on the paper, in Proof red as planned. |
| **Under10Archive:** one screen, the claim at the top and the way in at the bottom | Everything stacked at the top, empty space below | Home fits one screen: headline and summary at the top; the steps, **Start writing** and the font credit pinned to the bottom |
| **Under10Archive:** both halves always fill the screen | The paper stopped short when the page scrolled | The strip stays at the top on desktop, and the paper sticks just under it, so it always reaches the bottom of the screen (and the quota countdown stays in view) |
| **Lebedev:** a counted index, the current row marked | A plain table | **Your skills** shows its count in a small inverted box, and the row you point at gets the same red ▸ as the current page in the strip |
| **Lebedev:** columns spread across the full width | Name, kind and date crowded to the left | The name takes 45% of the width, so kind and date line up further right, and Download sits at the right edge |

Kept as it was: the single red accent, Fragment Mono only, the scramble as the one load moment.
On phones the halves stack; the example skill on Home is capped at 70% of the screen height so it stays a sample.

## Added after the references pass (2026-12-10)

| What | How it fits the design |
|---|---|
| **Scrolling** | Wheel scrolling eases (Lenis). The browser's grey bar is replaced by a hairline rail with a square thumb that turns red while you scroll and shows how far down you are (`043%`), like an index mark. Touch screens keep native scrolling; reduced motion keeps instant scrolling. |
| **Workflow orbit** | Pixel art on a small canvas scaled up without smoothing. The workflow is a square with cut corners and four red rays that turn in steps; steps circle it on up to four dotted rings (with more steps, they share rings, evenly spaced, so any number fits), each with a short trail. A pixel arrow runs from every step to its name in the side margins, like callouts on a technical drawing; on phones, where names don't fit, the steps carry numbers in a 3 × 5 pixel font instead. Steps you have are solid; steps to write are hollow with a blinking red core. It moves at 12 frames a second, like a sprite, pauses when off screen, and stands still with reduced motion. |
| **Cursor** | A pixel crosshair with an open centre, and corner brackets that follow on a spring. Over anything you can press, the brackets lock around it and turn red. Text boxes keep the normal text cursor; touch screens have none. It inverts its colour, so it reads on black and on paper. |

## Phase 9b redesign: Orbit (2026-12-12)

This section replaces the colours, type and Home layout above; everything else stands. Six drafts were made and judged on a canvas (pixel PC, neon dither, ASCII terminal, neon pixel PC, calm light, orbit). The user chose **Orbit**.

| What | Now |
|---|---|
| **Colours** | Deep space black, cream `#efe6d2` text and paper, muted `#a9b1c3`, rules `#26324c`, one warm signal `#ff7a45` (8.1:1 on black). Marks on paper use `#a63a0b` (5.2:1 on cream). Light theme: cream page, ink text, signal `#a63a0b`. |
| **Type** | Doto (dot-matrix) for headings, so they match the dithered planet; Geist for text; Geist Mono for labels, tabs and files. All three are bundled from the site itself (the CSP allows no outside fonts). |
| **Starfield** | Behind every page: about 650 stars at many depths drifting towards you, near ones bigger and brighter; moving the pointer shifts near ones more (parallax). Four far-off dithered worlds (a banded giant, a ringed one, two small ones) drift at their own depths. Hidden in the light theme; one still frame with reduced motion. |
| **Home** | A dithered planet (cream land, ink night side, orange rim light) turns slowly, with skill names on tilted dotted orbits that pass behind it. The words sit on the left. Signing in is a message that's already written: "Sign me in as [email] [password]", with a round send button; signed in, the same bar takes the request and sends it straight to planning. |
| **New** | Same layout as before (steps on the left, paper on the right), restyled: pill buttons, cream paper, orange caret. The workflow orbit now shows the run: the step being written turns orange with a flickering halo and an orange name; written steps get a ✓. |
| **Kept** | The cursor, the scroll rail, the paper sheet and its margin marks, the strip with quota and clock, both themes, 44 px targets, reduced motion. |

## Station redesign (2026-12-13)

Replaces the Orbit design. The approved prototypes are `docs/reference/station.html` (the station) and `docs/reference/terminal.html` (the departures board you type on).

| What | Now |
|---|---|
| **Screen** | One screen, no landing page: the visitor lands in the chat. The station behind, signs above, a medium departures board in the middle that leaves the station in view. |
| **Colours** | Board black `#0c0d10`, flap black `#15161a`, chalk `#f4eedc`, amber `#ffc23d` (your words, focus on the board), enamel `#173f38`, brass `#c99a45`, ink `#1a1410`, paper `#fffaf0`. The other pages are paper with ink text (5.3:1 or more); focus on paper is an ink ring, because amber is too faint there. |
| **Type** | Press Start 2P for the signs and headings, Barlow Condensed for the flaps, Overpass for reading, the system monospace for files. All bundled (`@fontsource`). |
| **Board** | One board for everything (`src/station/Terminal.tsx`). Columns Time, From, Message; long lines wrap onto the next row, never cut. You type on its two bottom rows (a real text box sits invisibly over them); Enter sends. Real buttons for every action sit in its footer, in normal case. |
| **Chat** | While talking, only your latest message and the reply. When the request is ready, the board clears to the safety check and plan checklist, then the plan: `1 One skill`, `2 Workflow`, and for a workflow the stops numbered from 3 on a rail line (`=O=`), the result as the terminus (`=#=`). Type a number to choose or switch a stop, `go` to write. |
| **Writing** | The skill streams onto the same board in its own letter case; only once it's written can you scroll up to the earlier messages. Then it prints there: the rule result, the file, Copy and Download, a button per file for a workflow. No popups. |
| **Lists** | My skills and the Gallery are numbered lists on the board: click a name or type its number, and the file opens on the board, scrollable, case kept, with Copy and Download below. |
| **Screen readers** | The tiles are hidden; a hidden mirror carries the same words as text: the conversation as a live log, the plan and stops as a status, the file in a `pre`, the lists as lists. |
| **Motion** | Letters ripple when the board changes (streamed text and files land at once); a train passes on Send. Reduced motion: no flips, no blinking cursor, no train. |
