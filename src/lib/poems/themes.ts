import type { Theme } from "./types.ts";

export const THEMES: Record<Theme, { binomial: string; scaleUnit: string }> = {
  work: { binomial: "Gadus deadlinus", scaleUnit: "8 hrs" },
  water: { binomial: "Gadus fluvialis", scaleUnit: "40 fathoms" },
  love: { binomial: "Gadus amatus", scaleUnit: "2 cups" },
};
