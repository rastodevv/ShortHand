# Author notes: choices made instead of asking the user

- **Name**: `recipe`, matching the folder name given for the output.
- **Scope**: one skill does both scaling and metric conversion; a factor of 1 covers "just convert".
- **Missing yield/target**: the skill asks for it; if the user wants it to just go ahead, it makes a stated assumption.
- **Metric targets**: grams for dry/solid, ml for liquids, tsp/tbsp kept (with g/ml) for small amounts, °C, cm.
- **Volume-to-weight**: done with a per-ingredient density table (references/conversions.md), not one universal factor; unknown ingredients get "≈".
- **Default cup**: US (240 ml) unless the recipe looks UK/Australian.
- **Rounding**: after scaling; 1 / 5 / 10 g steps by size; °C to nearest 5.
- **Non-linear items**: salt, spices, leavening flagged at extreme factors; pan size, time, temperature never multiplied; pan area scaled instead.
- **Output**: recipe's own structure, a heading with the factor, Notes section only for things that matter; original °F kept once at the oven step.
- **No script bundled**: the arithmetic is simple and the judgment (densities, rounding, non-linear items) is the hard part, so a reference table was more useful than code.
- **Skipped per instructions**: test cases, evals, benchmark, description optimization, packaging.
