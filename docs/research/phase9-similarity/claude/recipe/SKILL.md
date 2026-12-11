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
