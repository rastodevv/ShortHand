---
name: scale-recipe-to-metric
description: >-
  Scales a recipe to a requested serving count and converts its measurable quantities
  to metric units. Use when a user wants recipe portions changed, measurements
  metricated, or both.
---

# Scale Recipe to Metric

Takes a recipe and its original and requested serving counts, then returns the scaled recipe with measurable quantities in metric units.

## Input

- `recipe` (text, required): The complete recipe, including ingredient quantities, directions, and original yield/servings if available. If original servings cannot be determined from it, ask the user for them.
- `desired_servings` (number, required): The requested number of servings. If missing, non-positive, or not a number, ask the user to clarify before calculating.

## Procedure

1. Identify the original serving yield. Use an explicit yield in the recipe; do not guess from ingredient amounts. If it is absent or unclear, ask for the original servings and wait.
2. Calculate the scale factor as `desired_servings / original_servings`. Multiply every scalable ingredient quantity by this factor, including quantities mentioned in the directions when they refer to ingredients.
3. Convert measurable quantities to metric: mass to g or kg, volume to ml or L, and oven temperatures to °C. Convert customary volume units to metric volume (for example, 1 US cup = 237 ml, 1 US tablespoon = 15 ml, 1 US teaspoon = 5 ml). Use a clearly identified local standard when the recipe specifies a different cup or spoon.
4. Convert volume to mass only when a reliable ingredient-specific conversion is known. Otherwise keep it as metric volume; do not invent a density. Preserve count-based ingredients (such as eggs, cloves, or onions) as counts, scaling them and rounding to a practical whole count only when necessary. State any such rounding.
5. Retain ingredient names and cooking steps. Update any original yield, quantities, or unit-bearing instruction temperatures to match the new servings and metric units. Leave time and other non-measurement units unchanged.
6. Use sensible precision (usually nearest whole g or ml; use decimals only when useful for small amounts). Check that all measured ingredient quantities and temperatures are metric, the scale factor was applied consistently, and no unknown conversion was fabricated.

## Rules

- Ask for missing original servings or desired servings rather than silently assuming them.
- Do not change the recipe's proportions except for scaling and practical rounding of discrete counts.
- Do not turn a volume measurement into a weight without a trustworthy ingredient-specific conversion; explain when a metric volume is retained.
- Preserve important fractional small quantities at useful precision rather than rounding them to zero.

## Output

Return exactly these fields:

- `scaled_metric_recipe` (text): The complete scaled recipe, including updated servings, metric ingredient quantities, and directions. Note practical count rounding or any volume-to-mass conversion not made where relevant.

## Example

Input: `recipe`: "Makes 4 servings. Ingredients: 2 cups flour, 1 cup milk, 2 eggs. Mix ingredients and bake at 350°F for 25 minutes."; `desired_servings`: 2

Output:

- `scaled_metric_recipe`: "Makes 2 servings. Ingredients: 119 ml flour, 118 ml milk, 1 egg. Mix ingredients and bake at 177°C for 25 minutes. Flour and milk remain metric volume because no ingredient-specific mass conversion was provided."
