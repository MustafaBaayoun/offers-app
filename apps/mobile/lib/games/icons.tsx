import { memo } from "react";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";

/** Simple pictures for the puzzles. Each one has its own shape, so players never depend on color alone. */
const ICONS = [
  { color: "#d23f3f", draw: (c: string) => <><Circle cx={12} cy={14} r={8} fill={c} /><Path d="M12 7c0-3 2-5 5-5 0 3-2 5-5 5z" fill="#3f8f4f" /></> },
  { color: "#e0a010", draw: (c: string) => <><Circle cx={12} cy={12} r={5.5} fill={c} /><Path d="M12 1v4M12 19v4M1 12h4M19 12h4M4.2 4.2l2.9 2.9M16.9 16.9l2.9 2.9M4.2 19.8l2.9-2.9M16.9 7.1l2.9-2.9" stroke={c} strokeWidth={2.4} strokeLinecap="round" /></> },
  { color: "#2f8f4f", draw: (c: string) => <><Path d="M4 20C2 9 9 3 21 3c0 12-6 19-17 17z" fill={c} /><Path d="M4 20 15 9" stroke="#fff" strokeWidth={1.6} /></> },
  { color: "#2b6cb0", draw: (c: string) => <Path d="M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z" fill={c} /> },
  { color: "#7a4fb0", draw: (c: string) => <Path d="M19.5 15.5A9 9 0 1 1 10 3a7.5 7.5 0 0 0 9.5 12.5z" fill={c} /> },
  { color: "#d9702a", draw: (c: string) => <Path d="m12 2 3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.100l1.4-7L2 9.300l7-.8z" fill={c} /> },
  { color: "#d2588f", draw: (c: string) => <><Circle cx={12} cy={6} r={4} fill={c} /><Circle cx={18} cy={10.5} r={4} fill={c} /><Circle cx={15.6} cy={17.5} r={4} fill={c} /><Circle cx={8.4} cy={17.5} r={4} fill={c} /><Circle cx={6} cy={10.5} r={4} fill={c} /><Circle cx={12} cy={12.5} r={3.2} fill="#ffe08a" /></> },
  { color: "#1f9a9a", draw: (c: string) => <><Ellipse cx={10} cy={12} rx={8} ry={5.5} fill={c} /><Path d="m16 12 6-5v10z" fill={c} /><Circle cx={6} cy={11} r={1.2} fill="#fff" /></> },
  { color: "#8a5a35", draw: (c: string) => <><Path d="M2 12a10 9 0 0 1 20 0z" fill={c} /><Path d="M9 12h6v7a3 3 0 0 1-6 0z" fill="#e8cfa8" /></> },
  { color: "#5b6670", draw: (c: string) => <Path d="M7 19a5 5 0 0 1-.5-10A6 6 0 0 1 18 9.5 4.8 4.8 0 0 1 17.5 19z" fill={c} /> },
  { color: "#b3324f", draw: (c: string) => <Path d="M12 21C5 15.5 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.5-10 13z" fill={c} /> },
  { color: "#33489a", draw: (c: string) => <><Path d="M12 2 21 12 12 22 3 12z" fill={c} /><Path d="M12 6.5 17 12h-10z" fill="#fff" opacity={0.35} /></> },
] as const;

export const ICON_COLORS = ICONS.map((icon) => icon.color);

/** Draws a picture in its own color, or in a single color if one is given. */
export const Icon = memo(function Icon({ kind, size, color }: { kind: number; size: number; color?: string }) {
  const icon = ICONS[kind % ICONS.length];
  return <Svg width={size} height={size} viewBox="0 0 24 24">{icon.draw(color ?? icon.color)}</Svg>;
});
