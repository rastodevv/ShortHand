# IZZ in Python: build steps

Based on the video in `references/video-transcript.md`, adapted to IZZ. **Nothing is built yet.**

## Proposed stack (confirm before step 3)

| Part | Choice | Note |
|---|---|---|
| Web app | Django with server-rendered templates | Accounts, admin, forms and ar/en/tr translation come built in |
| Styling | Plain CSS with the colours in `DESIGN.md` | No JavaScript build step; small scripts only for the interactive parts |
| Database | Supabase Postgres + pgvector | Files in `data/` are for the old app; Django needs its own models, and sign-in moves from Supabase Auth to Django |
| Assistant | Reuse the Python code in `../site/ai` | |
| Hosting | Vercel | Replaces the video's Hostinger. Check Django on Vercel works before building on it |

The full feature list and locked decisions are in `../goal.md` (accounts required to buy, card payment only, offers, owner dashboard, Turkish legal pages).

## Steps

### 1. Install a design skill (video: upgrade 1)
- [ ] Install Anthropic's `frontend-design` plugin from **Plugins** in the sidebar.
- [ ] Use it together with `DESIGN.md`: keep the colours and basics, and let it decide the rest.

### 2. Prepare the project folder
- [x] `assets/`: logo, product photos, `BRAND.md`.
- [x] `DESIGN.md` and `design-model.yaml`.
- [x] `references/`: ref 1 to ref 4 added. Ready-to-send prompts are in `PROMPT.md`.

### 3. Plan before code
Switch to **plan mode**. The prompt has three parts: what and for whom, pages, look. Then add the goal.

> Build IZZ / عز, an online clothing store in Python (Django) for Arabic speakers in Turkey, plus English and Turkish visitors; prices in ₺.
> Pages: home, shop with filters, product, cart, checkout, account, how to order, contact, legal, owner dashboard. Suggest any that are missing.
> Look: use the colours and basics in DESIGN.md, decide the rest yourself, and use the logo, photos and BRAND.md in assets/. No placeholders.
> The main goal is to get visitors to complete an order. Read ../goal.md. Ask me your questions, then show the plan.

- [ ] Answer the questions, review, approve.

### 4. Build version 1
- [ ] Project, models, import the catalog, three languages (right to left for Arabic), light and dark.
- [ ] Storefront pages, then accounts, cart and checkout, then the dashboard.
- [ ] Run it locally and check each part before the next.

### 5. Design references (video: upgrade 2)
> Look at the screenshots in references/. Borrow their layout and feel, do not copy them. Keep the DESIGN.md colours. Give headlines and product photos more room.

### 6. One new page that tells your story
The video adds a "bespoke" page for custom jewellery. IZZ's closest match is **How to order**.
> Make How to order walk a visitor from choosing a piece to delivery, ending with a button to the shop. Match the site and keep it in the navigation.

### 7. Interactive product showcase (video: upgrade 3)
The video models a 3D bracelet in code. For clothes, use the real front, back, side and detail photos.
> On the product page, let visitors drag or swipe between the photos of a piece, with zoom. Keep every motion smooth and restrained; respect reduced motion.

### 8. Details and conversion (video: upgrade 4)
- [ ] Use the **annotate** tool in the preview: click a section and say what to change.
> What few changes would get more visitors to complete an order? List them and wait for me to pick.

Only real customer reviews; never invented ones.

### 9. Phone check (video: upgrade 5)
> Check every page on a phone screen in all three languages and both themes. Fix anything cramped, overlapping, or too small to tap.

Seen on the current site, don't repeat:
- [ ] Colour dots and header logo link under 44 px.
- [ ] Chat button covering product text.
- [ ] Homepage products cut off below the headline and buttons.

### 10. Publish
- [ ] Connect Vercel and publish to its free temporary address first.
- [ ] Add secrets in Vercel settings, never in the code.
- [ ] Check payment before going live (open question in `../goal.md`).

### 11. Domain and updates
- [ ] Buy and connect the domain; answer the registrar's confirmation email or the domain can be suspended.
- [ ] Allow up to a day for it to start working.
- [ ] Save a note in the project saying which Vercel project to update.
