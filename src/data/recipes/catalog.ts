import { auditCatalog, multiServingCandidates, additionalRecipes } from "./auditCatalog.ts";
import { validateRecipe } from "../../features/recipes/recipe.ts";
import type { Recipe } from "../../features/recipes/recipe.ts";

// Existing stable IDs remain intact; same-source HOT/ICE variants sit together in the UI.
const all = [...auditCatalog, ...multiServingCandidates, ...additionalRecipes];
const ids = new Set<string>();
for (const r of all) {
  validateRecipe(r);
  if (ids.has(r.id)) throw new Error("Duplicate recipe ID: " + r.id);
  ids.add(r.id);
}
export const recipes: readonly Recipe[] = all;
export type RecipeFilter = { search: string; style: "all" | Recipe["style"]; brewer: "all" | Recipe["brewer"] };
export function filterRecipes(filter: RecipeFilter): Recipe[] {
  const q = filter.search.trim().toLocaleLowerCase();
  return recipes.filter(r =>
    (filter.style === "all" || r.style === filter.style) &&
    (filter.brewer === "all" || r.brewer === filter.brewer) &&
    (!q || [r.name,r.barista,r.id,...(r.tags ?? [])].join(" ").toLocaleLowerCase().includes(q))
  );
}
export function variants(r: Recipe): Recipe[] {
  return r.groupId ? recipes.filter(x=>x.groupId===r.groupId) : [r];
}
