import { Stack } from "expo-router";
import { memo, useState } from "react";
import Svg, { Path } from "react-native-svg";
import { BIRD, FIELD, PIPE, STAR, flap, startBird, stepBird } from "../../lib/games/bird";
import { GameFrame, Piece, TapArea, field, useFrames, useScale } from "../../lib/games/ui";
import { useApp } from "../../lib/session";

const Star = memo(function Star({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 1l3.2 7 7.6.8-5.7 5.1 1.6 7.5L12 17.6 5.3 21.4l1.6-7.5L1.2 8.8l7.6-.8z" fill="#f2b01e" stroke="#a86f00" strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
});

export default function BirdScreen() {
  const { t } = useApp();
  const [game, setGame] = useState(() => startBird());
  const [started, setStarted] = useState(false);
  const scale = useScale(FIELD.width, FIELD.height, 90);
  const playing = started && !game.over;
  useFrames(playing, (dt) => setGame((g) => stepBird(g, dt)));

  const s = (n: number) => n * scale;
  const floor = FIELD.height - FIELD.ground;
  const size = BIRD.radius * 2;
  return (
    <>
      <Stack.Screen options={{ title: t.birdGame }} />
      <GameFrame name="bird" score={game.score} bonus={game.bonus} help={t.birdHelp} phase={playing ? "playing" : started ? "over" : "ready"}
        onStart={() => { setGame(startBird()); setStarted(true); }}>
        <TapArea label={t.birdHelp} disabled={!playing} onTap={() => setGame(flap)}
          style={[field, { width: s(FIELD.width), height: s(FIELD.height), backgroundColor: "#cfe9f3" }]}>
          {game.pipes.map((pipe, i) => {
            const bottom = pipe.gapTop + pipe.gap;
            return [
              <Piece key={`${i}a`} x={s(pipe.x)} y={-10} width={s(PIPE.width)} height={s(pipe.gapTop) + 10} color="#2f8f63" radius={6} />,
              <Piece key={`${i}b`} x={s(pipe.x)} y={s(bottom)} width={s(PIPE.width)} height={s(floor - bottom) + 10} color="#2f8f63" radius={6} />,
              !pipe.caught && (
                <Piece key={`${i}c`} x={s(pipe.x + PIPE.width / 2 - STAR)} y={s(pipe.starY - STAR)} width={s(STAR * 2)} height={s(STAR * 2)}>
                  <Star size={s(STAR * 2)} />
                </Piece>
              ),
            ];
          })}
          <Piece x={0} y={s(floor)} width={s(FIELD.width)} height={s(FIELD.ground)} color="#d9b679" />
          <Piece x={s(BIRD.x - BIRD.radius)} y={s(game.y - BIRD.radius)} width={s(size)} height={s(size)}
            color="#f2b01e" radius={s(BIRD.radius)} opacity={game.bonus.safe > 0 ? 0.5 : 1} rotate={Math.max(-25, Math.min(60, game.velocity / 9))}>
            <Piece x={s(17)} y={s(6)} width={s(6)} height={s(6)} color="#17201c" radius={s(3)} />
            <Piece x={s(24)} y={s(12)} width={s(10)} height={s(6)} color="#d9542b" radius={s(3)} />
            <Piece x={s(3)} y={s(13)} width={s(13)} height={s(8)} color="#d8930b" radius={s(4)} />
          </Piece>
        </TapArea>
      </GameFrame>
    </>
  );
}
