# Prompt: new hero, then match the rest

Paste into the Opus chat. Attach the concept image (the arches mockup) with it.

```text
Use the frontend-design skill. Redesign the home page hero, then adjust the rest of the site to match it.
The attached image (also at references/hero-target.webp) is only a rough sketch of the idea (model in front of an endless arch corridor), made by a weak image generator. Do not copy it. Make something clearly better: you decide composition, typography, arch design, depth, light and motion, and look at references/ for the level of ambition I want. Its logo, menu, prices, colour squares and people are not real.
Improve on these weak points: flat, copy-pasted arches; little real depth or atmosphere; no strong headline or type; thumbnails and buy controls that look like plain boxes stuck on; empty header; the model not feeling part of the scene's light.

ASSETS (assets/hero/):
- main-cut.png (front, main hero), side-cut.png, back-cut.png, full-cut.png: transparent cut-outs
- detail.png: embroidery close-up, not cut out; show it in a framed panel
- main.png, side.png, back.png, full.png: the originals with background
Make optimised WebP sizes from these; do not ship the large PNGs. Do not alter the man, the hoodie or its logos.

PRODUCT: the black STWD hoodie (slug winter-embroidered-hoodie, variant IZZ-415). Take name, price, old price, sizes and stock from the database. Never type them into the template.

HERO BACKGROUND, "the endless gates": a real 3D scene in which the camera glides forward forever through a succession of carved pointed gates in deep burgundy.
- Gates alternate: solid carved stone, then open eight-point-star lattice (mashrabiya) with thin brass edges, so the rhythm never looks copy-pasted.
- Warm light from the far end pours through the lattices and throws moving star-shaped shadows across the floor, the gates and softly onto the model.
- Real depth: haze, drifting dust, a polished reflective floor, near gates softly out of focus as they pass.
- A faint عز of light waits at the far end and is never reached.
- The view shifts gently with the mouse (phone: slight drift only). On scroll, the camera speeds up through the next gate and that gate's opening becomes the entrance to the page below. Scrolling stays normal and is never hijacked.
- Slow and calm at rest; the model and the add button stay the focus.
Build it with WebGL (three.js is already in static/vendor), no video file, seamless loop. Lighter version on phones, pause when off screen or the tab is hidden, a pause button, a still frame for reduced motion, and a still image if WebGL fails. Check the frame rate and tell me what you measured.

HERO LAYOUT (desktop). This is a suggestion; propose something stronger if you have it, keeping the same content and phone rules:
- Header sits transparently over the hero with our real logo and menu, and turns solid after scrolling past.
- Model in the centre, about 90% of screen height, running off the bottom edge.
- Numbered thumbnails on one side: front, side, back, full body, detail. Switching fades smoothly.
- On the other side: product name, price, size picker and the add button (same sign-in and stock rules as the product page). Show only colours we have model photos for: black.
- Everything fits on the first screen. Mirror correctly between Arabic and English/Turkish.
- Headline: propose a short one in Arabic, English and Turkish, and show me the options in your plan.
PHONE: design it separately. Photo in the top 70%, swipe between views, name, price, size and add button always reachable. The assistant button must not cover anything.

REST OF THE SITE:
- Home: one smooth transition from the dark gate scene into the page. Reuse its ideas quietly (pointed arch shapes, thin brass lines, warm light) on categories, product rows, the outfit board, how to order and the footer. Do not repeat the heavy animation.
- The "3 pieces for 1000" offer leaves the hero: give it its own clear section directly below.
- The featured section shows the same hoodie again: replace it, and keep its 3D viewer on the product page only.
- Check shop, product, cart, checkout, account, how to order, contact and legal pages so header, buttons, cards, spacing and type feel like the same brand. Keep forms and checkout calm and easy to read. Do not apply this to the owner dashboard beyond shared basics.
- Keep DESIGN.md colours, all three languages, light and dark themes. The hero stays dark in both.
- Do not change business rules, prices or data. Never invent reviews, ratings or numbers.

ORDER OF WORK:
1. Show me your plan first and wait for approval.
2. Build the hero only, show desktop and phone screenshots in Arabic and English, compare them with the concept image and references/, state honestly where yours is not clearly better than the concept, fix it, and wait for me.
3. After I approve, do the rest of the site.
4. Run the tests, then check every page on desktop and phone and report anything you could not verify.
```
