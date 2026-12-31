import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";
import { AdBanner } from "../../lib/AdBanner";
import { GAMES, loadBest, type GameName } from "../../lib/games/ui";
import { PointsCard } from "../../lib/PointsCard";
import { usePoints } from "../../lib/points";
import { useApp } from "../../lib/session";
import { gameIcons } from "../../lib/tabIcons";
import { Button, Txt, colors, styles } from "../../lib/ui";

export default function Games() {
  const { t } = useApp();
  const router = useRouter();
  const { points, reload } = usePoints();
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
      {points && <PointsCard points={points} reload={reload} games />}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {games.map((game) => {
          const Icon = gameIcons[game.name];
          return (
            <View key={game.name} style={[styles.card, { flexBasis: "45%", flexGrow: 1, padding: 16 }]}>
              <View style={styles.tile}><Icon color={colors.brand} /></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt title>{game.title}</Txt>
                {/* The first sentence. The game shows all of it before the round starts. */}
                <Txt muted>{game.help.split(". ")[0].replace(/\.$/, "")}.</Txt>
                {!!best[game.name] && <Txt muted>{t.best}: {best[game.name]}</Txt>}
              </View>
              <Button label={t.play} onPress={() => router.push(game.href)} />
            </View>
          );
        })}
      </View>
      <AdBanner />
    </ScrollView>
  );
}
