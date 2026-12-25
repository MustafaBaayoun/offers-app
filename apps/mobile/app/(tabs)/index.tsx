import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { GAMES, loadBest, type GameName } from "../../lib/games/ui";
import { usePoints } from "../../lib/points";
import { useApp } from "../../lib/session";
import { Button, Card, Txt, styles } from "../../lib/ui";

export default function Games() {
  const { t } = useApp();
  const router = useRouter();
  const { points } = usePoints();
  const [best, setBest] = useState<Partial<Record<GameName, number>>>({});

  useFocusEffect(useCallback(() => {
    Promise.all(GAMES.map(async (name) => [name, await loadBest(name)])).then((all) => setBest(Object.fromEntries(all)));
  }, []));

  const games = [
    { name: "bird", href: "/game/bird", title: t.birdGame, help: t.birdHelp },
    { name: "road", href: "/game/road", title: t.roadGame, help: t.roadHelp },
    { name: "tower", href: "/game/tower", title: t.towerGame, help: t.towerHelp },
    { name: "blocks", href: "/game/blocks", title: t.blocksGame, help: t.blocksHelp },
    { name: "tiles", href: "/game/tiles", title: t.tilesGame, help: t.tilesHelp },
    { name: "jars", href: "/game/jars", title: t.jarsGame, help: t.jarsHelp },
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
          {!!best[game.name] && <Txt>{t.best}: {best[game.name]}</Txt>}
          <Button label={t.play} onPress={() => router.push(game.href)} />
        </Card>
      ))}
    </ScrollView>
  );
}
