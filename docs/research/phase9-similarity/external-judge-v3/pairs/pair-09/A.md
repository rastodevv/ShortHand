=== SKILL.md ===
---
name: recipe
description: Scale a recipe to a different number of servings and convert every measurement to metric (grams, millilitres, °C, cm). Use this whenever the user pastes, uploads or links a recipe and wants it for more or fewer people, wants to double/halve/triple it, or wants cups, ounces, pounds, tablespoons or °F turned into metric — even if they only say "make this for 10" or "I don't have measuring cups" without naming scaling or conversion.
---

# Recipe scaler

Take a recipe in any format (pasted text, a file, a photo transcription), scale it to the
servings the user wants, and rewrite every measurement in metric. The result should be a
recipe someone can cook from directly with a kitchen scale and a measuring jug.

## 1. Read the recipe and the target

- Find the **original yield**: "serves 4", "makes 24 cookies", "one 23 cm cake". If none is
  stated, ask the user, or make a stated assumption if they want you to just proceed
  (e.g. "assuming this serves 4").
- Find the **target yield** from the request. "Double it" or "for 2 instead of 6" is enough.
  If the user gave no target, ask for one; if they only asked for metric, use a factor of 1.
- **Scale factor** = target ÷ original. Say it out loud in the output ("× 1.5") so the user
  can sanity-check it.

## 2. Scale each ingredient

Multiply every quantity by the factor, including fractions and ranges ("2–3 cloves" → scale
both ends). Most ingredients scale linearly, but a few do not, and blindly multiplying them
is the most common way a scaled recipe goes wrong:

- **Countable items** (eggs, cloves, whole onions): round to something you can actually use.
  For eggs, give the weight plus a practical count (one large egg ≈ 50 g without shell), so
  2.5 eggs becomes "125 g beaten egg (≈ 2½ large eggs)". In savoury dishes where precision
  doesn't matter, just round to the nearest whole item.
- **Salt, strong spices, chilli, baking soda/powder, yeast**: scale linearly but add a note
  when the factor is above ~2 or below ~0.5 that these may need adjusting to taste, because
  their effect does not grow in proportion to volume.
- **"To taste", "a pinch", "a handful"**: leave as written; don't invent a number.
- **Pan sizes, cooking times, oven temperature**: never multiply these. Temperature stays
  the same. Time and pan size change with geometry, so suggest a pan size that fits the
  new volume (pan area scales with the factor) and say the time may change and how to check
  doneness (skewer clean, internal temperature, colour).

## 3. Convert to metric

Use these targets:

| Kind | Metric unit |
|---|---|
| Dry/solid ingredients (flour, sugar, butter, cheese, nuts, chopped veg) | grams (g), kilograms above 1000 g |
| Liquids (water, milk, stock, oil, cream) | millilitres (ml), litres above 1000 ml |
| Small amounts (< 1 tbsp) of spices, leavening, extracts | keep as tsp/tbsp with the gram or ml value: "1 tsp (5 ml)" |
| Temperature | °C (and gas mark if the recipe used it) |
| Lengths, pan sizes | cm |

**Volume to weight needs a density.** A cup of flour and a cup of sugar weigh very different
amounts, so look up the ingredient in `references/conversions.md` instead of using one
universal factor. If the ingredient is not in the table, estimate from the closest similar
ingredient and mark it with "≈" so the user knows it is an estimate. That file also holds
the unit factors, the US vs UK vs Australian cup and spoon differences, oven temperatures
with gas marks, and pan sizes, so read it once before converting.

**Rounding** — round to what a home cook can measure, after scaling, not before (rounding
early compounds the error):
- under 10 g/ml: nearest 1 (or 0.5 for leavening and salt)
- 10–100 g/ml: nearest 5
- over 100 g/ml: nearest 10
- °C: nearest 5

If the source unit is ambiguous (a "cup" in an Australian or UK recipe, "ounces" of a
liquid), say which interpretation you used. Assume US customary units unless the recipe's
origin or spelling suggests otherwise.

## 4. Output

Keep the recipe's own structure and wording; change only the numbers and units. Use this
layout:

```
# [Recipe name] — serves [target] (scaled × [factor] from [original])

## Ingredients
- 375 g plain flour
- 240 ml whole milk
- 1½ tsp (7 g) baking powder
...

## Method
[Original steps, with any quantities, temperatures and pan sizes inside the text also
converted: "bake at 180 °C (350 °F) in a 23 × 33 cm pan".]

## Notes
- [Only what matters: non-linear ingredients, pan/time changes, estimated conversions,
  assumptions about yield or cup type.]
```

Put the original °F in brackets once, at the oven temperature, since people often check it
against their oven dial. Otherwise don't keep the imperial values; the user asked for metric
and duplicates make the list harder to read.

## Example

Input: "Pancakes, serves 4: 1½ cups all-purpose flour, 2 tbsp sugar, 1¼ cups milk, 1 egg,
3 tbsp melted butter. Scale to 6."

Output (factor × 1.5):
- 280 g plain (all-purpose) flour
- 40 g sugar
- 450 ml milk
- 75 g beaten egg (≈ 1½ eggs; use 1 large + 1 small)
- 65 g butter, melted


=== references/conversions.md ===
# Conversions

Contents: 1. Volume units · 2. Weight units · 3. Temperature · 4. Length and pans ·
5. Ingredient densities

## 1. Volume units

| Unit | ml |
|---|---|
| US cup | 240 (legal cup; 236.6 exact) |
| UK / Australian / metric cup | 250 |
| US fluid ounce | 30 (29.6 exact) |
| UK fluid ounce | 28.4 |
| US pint | 475 |
| UK pint | 570 |
| US quart | 950 |
| US gallon | 3800 |
| tablespoon (US/UK) | 15 |
| Australian tablespoon | 20 |
| teaspoon | 5 |
| dessertspoon (UK) | 10 |
| stick of butter (US) | ½ cup = 113 g |

## 2. Weight units

| Unit | g |
|---|---|
| ounce (oz) | 28.35 |
| pound (lb) | 454 |

"Ounces" of a liquid in a US recipe usually means fluid ounces; for dry ingredients it means
weight. If unclear, say which you assumed.

## 3. Temperature

°C = (°F − 32) × 5/9, rounded to the nearest 5. Fan/convection ovens: suggest 20 °C lower
only if the recipe was written for a conventional oven and the user mentions a fan oven.

| °F | °C | Gas mark |
|---|---|---|
| 250 | 120 | ½ |
| 275 | 140 | 1 |
| 300 | 150 | 2 |
| 325 | 160 | 3 |
| 350 | 180 | 4 |
| 375 | 190 | 5 |
| 400 | 200 | 6 |
| 425 | 220 | 7 |
| 450 | 230 | 8 |
| 475 | 240 | 9 |

## 4. Length and pans

1 inch = 2.54 cm. Common pans: 8 in square → 20 cm; 9 in round → 23 cm; 9 × 13 in →
23 × 33 cm; 9 × 5 in loaf → 23 × 13 cm; 10 in tube/Bundt → 25 cm.

When scaling a baked recipe, pan **area** should change by the scale factor so the depth (and
roughly the bake time) stays the same. For a round pan, new diameter = old diameter × √factor.

## 5. Ingredient densities (grams per US cup, 240 ml)

For a tablespoon divide by 16, for a teaspoon by 48. For a 250 ml cup multiply by 1.04.

| Ingredient | g / cup |
|---|---|
| All-purpose / plain flour | 125 |
| Bread flour | 130 |
| Whole-wheat flour | 120 |
| Cake flour | 115 |
| Almond flour | 100 |
| Cornstarch / cornflour | 120 |
| Cocoa powder | 85 |
| Granulated / caster sugar | 200 |
| Brown sugar, packed | 215 |
| Powdered / icing sugar | 120 |
| Honey, maple syrup, golden syrup | 340 |
| Butter | 227 |
| Oil (vegetable, olive) | 215 (or keep as 240 ml) |
| Water, milk, stock, juice | 240 (give as ml) |
| Heavy / double cream | 240 (give as ml) |
| Yogurt, sour cream | 245 |
| Rolled oats | 90 |
| Uncooked white rice | 190 |
| Dried lentils | 200 |
| Grated parmesan | 100 |
| Shredded cheddar / mozzarella | 110 |
| Chopped nuts | 120 |
| Chocolate chips | 170 |
| Raisins | 150 |
| Peanut butter | 260 |
| Breadcrumbs, dry | 110 |
| Chopped onion | 160 |
| Fresh spinach, loosely packed | 30 |
| Fresh herbs, chopped | 40 |

Small-amount staples (per teaspoon): table salt 6 g, kosher salt (Diamond Crystal) 3 g,
kosher salt (Morton) 5 g, baking powder 4 g, baking soda 5 g, instant/active dry yeast 3 g,
ground spices ≈ 2–3 g, vanilla extract 5 ml.

Countable items: large egg ≈ 50 g without shell (yolk 18 g, white 32 g); medium onion ≈ 150 g;
garlic clove ≈ 5 g; medium lemon ≈ 45 ml juice.
