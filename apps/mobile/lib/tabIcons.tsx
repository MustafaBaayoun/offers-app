import Svg, { Path } from "react-native-svg";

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
