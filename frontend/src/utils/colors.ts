import type { Color } from "../types/game";

export const COLORS: Color[] = ["red", "blue", "green", "yellow"];

export const colorHex: Record<Color, string> = {
  red: "#ef4444",
  blue: "#3b82f6",
  green: "#22c55e",
  yellow: "#facc15",
};

export const colorText: Record<Color, string> = {
  red: "text-red-700",
  blue: "text-blue-700",
  green: "text-green-700",
  yellow: "text-yellow-700",
};

export const colorSoft: Record<Color, string> = {
  red: "bg-red-50 border-red-200",
  blue: "bg-blue-50 border-blue-200",
  green: "bg-green-50 border-green-200",
  yellow: "bg-yellow-50 border-yellow-200",
};

export const colorSolid: Record<Color, string> = {
  red: "bg-red-500",
  blue: "bg-blue-500",
  green: "bg-green-500",
  yellow: "bg-yellow-400",
};

export function readableColor(color: Color) {
  return color === "yellow" ? "#713f12" : "#ffffff";
}

