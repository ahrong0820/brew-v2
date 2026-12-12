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
export function dripperLabel(r: Recipe): string {
  if (r.tags?.includes("Hario Alpha")) return "HARIO ALPHA";
  if (r.brewer==="other" && r.tags?.includes("Steadfast")) return "STEADFAST";
  return ({v60:"V60",neo:"HARIO NEO",clever:"MR. CLEVER",switch:"HARIO SWITCH","neo-switch":"HARIO NEO SWITCH",other:"기타 드리퍼"})[r.brewer];
}
const brewerAliases: Record<Recipe["brewer"],string> = {
  v60:"하리오 HARIO V60",neo:"하리오 HARIO 네오 NEO",clever:"클레버 CLEVER MR. CLEVER",
  switch:"하리오 HARIO 스위치 SWITCH","neo-switch":"하리오 HARIO 네오 NEO 스위치 SWITCH",other:"기타 드리퍼"
};
function dripperSearch(r: Recipe): string {
  const label=dripperLabel(r);
  const aliases=label==="HARIO ALPHA"?"하리오 HARIO 알파 ALPHA":label==="STEADFAST"?"스테드패스트 STEADFAST":brewerAliases[r.brewer];
  const tags=(r.tags??[]).join(" ");
  return [label,aliases,...(/steadfast/i.test(tags)?["스테드패스트 STEADFAST"]:[]),...(/\bneo\b/i.test(tags)?["하리오 HARIO 네오 NEO"]:[]),...(/\balpha\b/i.test(tags)?["하리오 HARIO 알파 ALPHA"]:[]),...(/\bswitch\b/i.test(tags)?["스위치 SWITCH"]:[])].join(" ");
}
export function filterRecipes(filter: RecipeFilter): Recipe[] {
  const q = filter.search.trim().toLocaleLowerCase();
  return recipes.filter(r =>
    (filter.style === "all" || r.style === filter.style) &&
    (filter.brewer === "all" || r.brewer === filter.brewer) &&
    (!q || [r.name,r.barista,r.id,dripperSearch(r),...(r.tags ?? [])].join(" ").toLocaleLowerCase().includes(q))
  );
}
export function variants(r: Recipe): Recipe[] {
  return r.groupId ? recipes.filter(x=>x.groupId===r.groupId) : [r];
}
