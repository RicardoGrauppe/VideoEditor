import { interpolate } from "remotion";
import type { DynamicInsertEntrance } from "../lib/visual-plan";

export function insertEntranceMotion(
  entrance: DynamicInsertEntrance,
  enterP: number
): { tx: number; ty: number; sc: number; opMul: number } {
  switch (entrance) {
    case "slide-up":
      return {
        tx: 0,
        ty: interpolate(enterP, [0, 1], [52, 0]),
        sc: 1,
        opMul: interpolate(enterP, [0, 1], [0.2, 1]),
      };
    case "slide-left":
      return {
        tx: interpolate(enterP, [0, 1], [-48, 0]),
        ty: 0,
        sc: 1,
        opMul: interpolate(enterP, [0, 1], [0.25, 1]),
      };
    case "slide-right":
      return {
        tx: interpolate(enterP, [0, 1], [48, 0]),
        ty: 0,
        sc: 1,
        opMul: interpolate(enterP, [0, 1], [0.25, 1]),
      };
    case "fade-zoom":
      return {
        tx: 0,
        ty: 0,
        sc: interpolate(enterP, [0, 1], [0.88, 1]),
        opMul: interpolate(enterP, [0, 1], [0, 1]),
      };
    case "soft-rise":
      return {
        tx: 0,
        ty: interpolate(enterP, [0, 1], [24, 0]),
        sc: 1,
        opMul: interpolate(enterP, [0, 1], [0.5, 1]),
      };
    case "spring-pop":
    default:
      return {
        tx: 0,
        ty: interpolate(enterP, [0, 1], [16, 0]),
        sc: interpolate(enterP, [0, 1], [0.86, 1]),
        opMul: interpolate(enterP, [0, 1], [0.15, 1]),
      };
  }
}
