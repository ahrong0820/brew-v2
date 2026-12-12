// Brew Desk 2.0: draft data contract. No runtime grinder conversion.
export type Amount = number | { min: number; max: number };
export type Grinder = "k-ultra-no-rub" | "encore" | "e80";
export type Source = { url: string; label: string; location?: string; checkedOn?: string; status: "confirmed" | "partial" | "unreviewed" };
export type GrindReference = { value: Amount; basis: "direct" | "usage" | "conversion"; calibration: string; sources: Source[]; note?: string };
// Uncalibrated third-party settings are display-only, never personal defaults.
export type ExternalGrindReference = GrindReference & { grinder: "k-ultra"; calibrationStatus: "unknown" };
export type Action = "pour" | "wait" | "stir" | "open" | "close" | "tare" | "add-coffee" | "bypass" | "ice" | "finish";
export type Step = {
  id: string; label: string; start: number; end: number;
  actions: readonly Action[]; cue: string;
  // Physical brew water added; scale targets are derived, never duplicated.
  waterDelta?: number;
  // Separate additions; null means known to be needed but quantity unspecified.
  bypass?: Amount;
  ice?: Amount | null;
  // Known lower bound when exact ice quantity and upper bound are unspecified.
  iceMinimum?: number;
  trigger?: "before-extraction" | "after-extraction";
};
export type Recipe = {
  id: string; name: string; barista: string;
  brewer: "v60" | "neo" | "clever" | "switch" | "neo-switch" | "other";
  style: "hot" | "iced"; groupId?: string; tags?: readonly string[];
  revision: string; review: "draft" | "confirmed";
  dose: number; dosePolicy: { type: "fixed" } | { type: "scalable"; min: number; max: number };
  water: { brew: number; bypass?: Amount; ice?: Amount | null; iceMinimum?: number };
  temperature: { display: string; status: "verified" | "app-default" | "unknown" | "unreviewed" };
  grind: { original: string; references: Partial<Record<Grinder, GrindReference>>; externalReferences?: readonly ExternalGrindReference[] };
  recommendedRoast?: { display: string; source: Source };
  timing: { targetSeconds: number; range?: { min: number; max: number }; minFinishSeconds?: number; note?: string };
  steps: readonly Step[]; notes: readonly string[]; sources: readonly Source[];
};
export type ScaledStep = Step & {
  actualBrewTotal: number; scaleTarget: number;
  // Both values are water only, never beverage yield.
};
export type BrewPlan = {
  recipeId: string; originalDose: number; dose: number; scaled: boolean;
  water: Recipe["water"]; totalInput: Amount | null;
  temperature: Recipe["temperature"]; grind: Recipe["grind"];
  timing: Recipe["timing"]; steps: ScaledStep[];
  adjustment: string | null;
};
function requireValid(ok: boolean, message: string): asserts ok {
  if (!ok) throw new Error(message);
}
function whole(n: number) { return Number.isSafeInteger(n) && n >= 0; }
function bounds(a: Amount): [number, number] { return typeof a === "number" ? [a,a] : [a.min,a.max]; }
function validAmount(a: Amount) { const [lo,hi] = bounds(a); return whole(lo) && whole(hi) && lo <= hi; }
function sameAmount(a: Amount | null | undefined, b: Amount | null | undefined) {
  if (a == null || b == null) return a === b;
  const [lo,hi] = bounds(a), [l,h] = bounds(b);
  return lo === l && hi === h;
}
export function validateRecipe(r: Recipe): void {
  requireValid(Boolean(r.id && r.name && r.barista && r.revision), "Missing recipe identity");
  requireValid(whole(r.dose) && r.dose > 0 && whole(r.water.brew) && r.water.brew > 0, "Invalid base amounts");
  const p = r.dosePolicy;
  if (p.type === "scalable") requireValid(whole(p.min) && whole(p.max) && p.min > 0 && p.min <= r.dose && r.dose <= p.max, "Invalid dose bounds");
  requireValid(whole(r.timing.targetSeconds) && r.timing.targetSeconds > 0, "Invalid target time");
  if (r.timing.range) requireValid(validAmount(r.timing.range) && r.timing.range.min <= r.timing.targetSeconds && r.timing.targetSeconds <= r.timing.range.max, "Invalid timing range");
  if (r.water.bypass !== undefined) requireValid(validAmount(r.water.bypass), "Invalid bypass");
  if (r.water.ice != null) requireValid(validAmount(r.water.ice), "Invalid ice");
  if (r.water.iceMinimum !== undefined) requireValid(r.water.ice === null && whole(r.water.iceMinimum) && r.water.iceMinimum > 0, "Invalid ice minimum");
  if (r.recommendedRoast) requireValid(Boolean(r.recommendedRoast.display) && r.recommendedRoast.source.status === "confirmed", "Roast requires confirmed source");
  for (const ref of [...Object.values(r.grind.references), ...(r.grind.externalReferences ?? [])]) {
    const [lo, hi] = bounds(ref.value);
    requireValid(Number.isFinite(lo) && Number.isFinite(hi) && lo >= 0 && lo <= hi && Boolean(ref.calibration) && ref.sources.length > 0, "Invalid grind reference");
  }
  for (const ref of r.grind.externalReferences ?? []) requireValid(ref.grinder === "k-ultra" && ref.calibrationStatus === "unknown", "Invalid external grind calibration");
  const ids = new Set<string>();
  let end = 0, total = 0, bypassCount = 0, iceCount = 0, after = false;
  for (const s of r.steps) {
    requireValid(Boolean(s.id && s.label && s.cue) && s.actions.length > 0 && !ids.has(s.id), "Invalid/duplicate step");
    ids.add(s.id);
    requireValid(whole(s.start) && whole(s.end) && s.start <= s.end, "Invalid step time");
    if (s.trigger === "before-extraction") {
      requireValid(end === 0 && !after && s.start === 0 && s.end === 0, "Invalid before-extraction step");
    } else if (s.trigger === "after-extraction") {
      requireValid(end === r.timing.targetSeconds && s.start === end && s.end === end, "After-extraction step must be manual at target boundary");
      after = true;
    } else {
      requireValid(!after && s.start === end && s.end <= r.timing.targetSeconds, "Gap/overlap or invalid step order");
      end = s.end;
    }
    const delta = s.waterDelta ?? 0;
    requireValid(whole(delta) && (delta === 0 || (s.actions.includes("pour") && !s.trigger)), "Invalid brew water delta");
    requireValid(!(s.actions.includes("tare") && delta > 0), "Tare and pour must be separate steps");
    total += delta;
    if (s.bypass !== undefined) {
      bypassCount++;
      requireValid(s.actions.includes("bypass") && s.trigger === "after-extraction" && sameAmount(s.bypass,r.water.bypass), "Bypass mismatch");
    }
    if (s.iceMinimum !== undefined) requireValid(s.ice === null && s.iceMinimum === r.water.iceMinimum, "Ice minimum mismatch");
    if (s.ice !== undefined) {
      iceCount++;
      requireValid(s.actions.includes("ice") && Boolean(s.trigger) && sameAmount(s.ice,r.water.ice) && s.iceMinimum === r.water.iceMinimum, "Ice mismatch");
    }
  }
  requireValid(end === r.timing.targetSeconds && total === r.water.brew, "Brew timeline/total mismatch");
  if (r.timing.minFinishSeconds !== undefined) {
    const lastStart = r.steps.filter(s=>!s.trigger).at(-1)?.start ?? Infinity;
    requireValid(whole(r.timing.minFinishSeconds) && r.timing.minFinishSeconds >= lastStart && r.timing.minFinishSeconds <= r.timing.targetSeconds, "Invalid minimum finish time");
  }
  requireValid(bypassCount === (r.water.bypass === undefined ? 0 : 1) && iceCount === (r.water.ice === undefined ? 0 : 1), "Missing/duplicate separate addition");
}
function scaleAmount(a: Amount, factor: number): Amount {
  return typeof a === "number" ? Math.round(a * factor) : { min: Math.round(a.min * factor), max: Math.round(a.max * factor) };
}
function totalInput(w: Recipe["water"]): Amount | null {
  if (w.ice === null) return null;
  const [bl,bh] = bounds(w.bypass ?? 0), [il,ih] = bounds(w.ice ?? 0);
  const min = w.brew + bl + il, max = w.brew + bh + ih;
  return min === max ? min : { min,max };
}
function adjustment(r: Recipe, dose: number): string | null {
  if (dose === r.dose) return null;
  if (r.brewer === "v60" || r.brewer === "neo") return dose > r.dose
    ? "배수가 느리면 조금 더 굵게, 맛과 열 보존을 고려해 온도를 조금 낮게 조정할 수 있습니다."
    : "배수가 빠르면 조금 더 가늘게, 필요할 때 온도를 조금 높게 조정할 수 있습니다.";
  return "침지·배수 시간과 맛을 확인하고 필요한 경우에만 분쇄도 또는 온도를 조정하세요.";
}
export function createBrewPlan(r: Recipe, dose = r.dose): BrewPlan {
  validateRecipe(r);
  const p = r.dosePolicy;
  requireValid(whole(dose) && dose > 0 && (p.type === "fixed" ? dose === r.dose : dose >= p.min && dose <= p.max), "Dose outside recipe policy");
  const factor = dose / r.dose;
  const water: Recipe["water"] = { brew: Math.round(r.water.brew * factor) };
  if (r.water.bypass !== undefined) water.bypass = scaleAmount(r.water.bypass,factor);
  if (r.water.ice !== undefined) water.ice = r.water.ice === null ? null : scaleAmount(r.water.ice,factor);
  if (r.water.iceMinimum !== undefined) water.iceMinimum = Math.ceil(r.water.iceMinimum * dose / r.dose);
  let cumulative = 0, previous = 0, tareAt = 0;
  const steps = r.steps.map((s): ScaledStep => {
    cumulative += s.waterDelta ?? 0;
    const actual = Math.round(cumulative * factor);
    if (s.actions.includes("tare")) tareAt = actual;
    const step: ScaledStep = { ...s, actions: [...s.actions], actualBrewTotal: actual, scaleTarget: actual - tareAt };
    if (s.waterDelta !== undefined) step.waterDelta = actual - previous;
    if (s.bypass !== undefined) step.bypass = scaleAmount(s.bypass,factor);
    if (s.ice !== undefined) step.ice = s.ice === null ? null : scaleAmount(s.ice,factor);
    if (s.iceMinimum !== undefined) step.iceMinimum = Math.ceil(s.iceMinimum * dose / r.dose);
    previous = actual;
    return step;
  });
  return { recipeId:r.id, originalDose:r.dose, dose, scaled:dose !== r.dose, water, totalInput:totalInput(water), temperature: structuredClone(r.temperature), grind:structuredClone(r.grind), timing:structuredClone(r.timing), steps, adjustment:adjustment(r,dose) };
}
