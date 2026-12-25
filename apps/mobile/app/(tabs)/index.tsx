import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { loadBest, type GameName } from "../../lib/games/ui";
import { usePoints } from "../../lib/points";
import { useApp } from "../../lib/session";
import { Button, Card, Txt, styles } from "../../lib/ui";

export default function Games() {
  const { t } = useApp();
  const router = useRouter();
  const { points } = usePoints();
  const [best, setBest] = useState<Record<GameName, number>>({ bird: 0, road: 0, tower: 0 });

  useFocusEffect(useCallback(() => {
    Promise.all([loadBest("bird"), loadBest("road"), loadBest("tower")]).then(([bird, road, tower]) => setBest({ bird, road, tower }));
  }, []));

  const games = [
    { name: "bird", href: "/game/bird", title: t.birdGame, help: t.birdHelp },
    { name: "road", href: "/game/road", title: t.roadGame, help: t.roadHelp },
    { name: "tower", href: "/game/tower", title: t.towerGame, help: t.towerHelp },
  ] as const;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {points && (
        <Card>
          <View style={styles.row}>
            <Txt title>{t.yourPoints}</Txt>
            <Text style={styles.percent}>{points.balance}</Text>
          </View>
          <Txt muted>{points.rounds_left > 0 ? t.roundOffer(points.points_per_round, points.round_seconds, points.rounds_left) : t.roundsDone}</Txt>
        </Card>
      )}
      {games.map((game) => (
        <Card key={game.name}>
          <Txt title>{game.title}</Txt>
          <Txt muted>{game.help}</Txt>
          {best[game.name] > 0 && <Txt>{t.best}: {best[game.name]}</Txt>}
          <Button label={t.play} onPress={() => router.push(game.href)} />
        </Card>
      ))}
    </ScrollView>
  );
}
