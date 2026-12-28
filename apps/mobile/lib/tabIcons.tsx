import Svg, { Path } from "react-native-svg";
import type { GameName } from "./games/ui";

const icon = (d: string) => ({ color }: { color: unknown }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={String(color)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
    <Path d={d} />
  </Svg>
);
export const play = icon("M7 4l13 8-13 8z");
export const tag = icon("M3 12V3h9l9 9-9 9zM7.5 7.5h.01");
export const ticket = icon("M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 6v12");
export const person = icon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0");
export const chart = icon("M4 20V10M10 20V4M16 20v-7M22 20H2");
export const scan = icon("M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16");
export const card = icon("M3 6h18v12H3zM3 10h18");

export const gameIcons: Record<GameName, ReturnType<typeof icon>> = {
  bird: icon("M3 12a8 8 0 0 0 8 8c5 0 8-3.5 8-8V9a4 4 0 0 0-8 0c0 2-2 3-8 3zM19 9l3 1-3 1.5M15 8.5h.01"),
  road: icon("M7 3 4 21M17 3l3 18M12 4v3M12 10.5v3M12 17v3"),
  tower: icon("M8 15h8v6H8zM10 9h8v6h-8zM7 3h8v6H7z"),
  blocks: icon("M3 14h7v7H3zM10 14h7v7h-7zM10 7h7v7h-7z"),
  tiles: icon("M4 8h11v13H4zM8 8V4h12v13h-5"),
  jars: icon("M7 3h10M8 3v4l-2 3v11h12V10l-2-3V3M6 14h12"),
};
