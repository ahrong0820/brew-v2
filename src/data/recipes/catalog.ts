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
export const brewerNames:Record<Recipe["brewer"],string>={v60:"V60",neo:"NEO",clever:"클레버",switch:"스위치","neo-switch":"NEO 스위치",other:"기타 드리퍼"};
export function dripperLabel(r:Recipe):string {
 return r.tags?.includes("Hario Alpha")?"HARIO ALPHA":r.brewer==="other"&&r.tags?.includes("Steadfast")?"STEADFAST":({v60:"V60",neo:"HARIO NEO",clever:"MR. CLEVER",switch:"HARIO SWITCH","neo-switch":"HARIO NEO SWITCH",other:"기타 드리퍼"})[r.brewer];
}
const aliases:Record<Recipe["brewer"],string>={v60:"하리오 hario 브이육공",neo:"하리오 hario 네오",clever:"클레버 clever",switch:"하리오 hario 스위치 switch","neo-switch":"하리오 hario 네오 neo 스위치 switch",other:""};
export function filterRecipes(filter: RecipeFilter): Recipe[] {
  const q = filter.search.trim().toLocaleLowerCase();
  return recipes.filter(r =>
    (filter.style === "all" || r.style === filter.style) &&
    (filter.brewer === "all" || r.brewer === filter.brewer) &&
    (!q || [r.name,r.barista,r.id,brewerNames[r.brewer],dripperLabel(r),aliases[r.brewer],r.tags?.includes("Hario Alpha")?"하리오 알파":"",r.tags?.includes("Steadfast")?"스테드패스트":"",...(r.tags ?? [])].join(" ").toLocaleLowerCase().includes(q))
  );
}
export function variants(r: Recipe): Recipe[] {
  return r.groupId ? recipes.filter(x=>x.groupId===r.groupId) : [r];
}
