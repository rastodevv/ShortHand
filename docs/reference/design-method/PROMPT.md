# Prompts for the new chat

Before sending: install the `frontend-design` plugin, start a new chat in the `izz-python` folder, pick Opus, switch to **plan mode**.
Send prompt 1 first. Send each later one only after the step before it works.

## 1. Plan and build version 1

```text
Use the frontend-design skill.

WHAT AND WHO: Build IZZ / عز, an online clothing store written in Python, for Arabic speakers in Turkey plus English and Turkish visitors. Prices are in ₺. I am thinking of Django; tell me if something fits better.

PAGES: home, shop with filters and search, product, cart, checkout, account (sign up, sign in, favourites, orders), how to order, contact, legal pages, owner dashboard. Suggest any that are missing.

LOOK: use the colours and basics in DESIGN.md and decide the rest yourself. Use the logo and real product photos in assets/ (see assets/BRAND.md). No placeholders.

GOAL: get visitors to complete an order.

Read DESIGN.md, BUILD-STEPS.md and ../goal.md first. Where ../goal.md names the old Next.js stack or old design, this prompt and DESIGN.md win; its features and business rules still apply. You may read the old store in ../site to learn how features and business rules work (offers, stock, orders, security). Do not copy its design, layout or components, and do not change it. Product data is in data/.

Never invent reviews, ratings, customer numbers or products.

Ask me your questions, then show me the plan. Do not write code until I approve it.
```

## 2. Design references

```text
Look at the references in references/: ref-1-frames.jpg, ref-2-frames.jpg and ref-3-frames.jpg are frames from the videos ref-1.mp4 to ref-3.mp4, and ref-4.png is a still.
Borrow their layout and feel, do not copy them:
- ref 1: a large headline overlapping the main image, thin lines labelling each piece, small thumbnails to switch.
- ref 2: big section titles, roomy product rows, one featured product with short feature cards around it, a large brand name in the footer.
- ref 3: one big hero piece, vertical category word, colour and size picking right beside it.
- ref 4: calm white space, one outfit with each piece in its own floating card.
Keep our DESIGN.md colours, logo and photos. Do not copy their brands, text, numbers or ratings. Give headlines and product photos room to breathe.
```

## 3. A new story page

```text
Make "How to order" a page that walks a visitor from choosing a piece to receiving it, step by step, with a button to the shop at the end. Match the rest of the site and add it to the navigation.
```

## 4. Interactive showcase (send these one at a time)

```text
Take our signature piece, the embroidered STWD oversize hoodie, using its photos in assets/products. Build it in 3D right on the home page, modelled in code, on a calm studio background with warm light and a soft shadow. Visitors can grab it, rotate it and zoom. If it looks less real than the photos, tell me and show a photo-based version.
```

```text
Add a "Bring to life" button that makes the hoodie move, slow and smooth, nothing cartoonish.
```

```text
Add a "Take apart" button that separates it into hood, body, sleeves, pocket and embroidery, each with a small label. Only label details we really know.
```

```text
Add a "Film mode" button that slowly circles the camera around it like a product commercial. Keep every motion smooth and restrained, and respect reduced motion.
```

## 5. Details and conversion

Use the **annotate** tool in the preview to click a section and say what to change. Then:

```text
What few changes would get more visitors to complete an order? List them and wait for me to pick.
```

## 6. Phone check

```text
Check the site on a phone screen, in all three languages and both themes, and fix anything cramped, overlapping or too small to tap.
```

## 7. Publish

```text
Publish this site to Vercel on its free temporary address first. Show me your plan and wait for my approval. Then save a note in the project saying which Vercel project to update.
```

Add the Vercel connector from **Plugins** first. For a domain: buy it, answer the confirmation email, and allow up to a day.
