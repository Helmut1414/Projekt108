import { Platform } from "react-native";

export const C = {
  bg: "#13100e", surface: "#1d1916", card: "#272220", line: "#3a332e",
  ink: "#f3ece2", dim: "#a89c90", accent: "#e39b4a", accentInk: "#2a1806",
  ok: "#6cc79a", warn: "#e8b84a", bad: "#e8776d", pl: "#d9534f", g: "#5b8fd9",
};
export const serif = Platform.select({ ios: "Georgia", android: "serif", default: "Georgia" });
