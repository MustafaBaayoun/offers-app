import { ScrollView, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useApp } from "../lib/session";
import { Button, Card, Txt, styles } from "../lib/ui";

/** The first screen: asks once which layout this phone should show. */
export default function Choose() {
  const { lang, t, setLang, setMode } = useApp();
  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.percent, { marginTop: 32 }]}>{t.appName}</Text>
        <Txt title>{t.chooseTitle}</Txt>
        <Card>
          <Txt>{t.playerHelp}</Txt>
          <Button label={t.player} onPress={() => setMode("player")} />
        </Card>
        <Card>
          <Txt>{t.businessHelp}</Txt>
          <Button label={t.business} onPress={() => setMode("business")} />
        </Card>
        <Txt muted>{t.chooseHelp}</Txt>
        <Button kind="plain" label={t.language} onPress={() => setLang(lang === "ar" ? "en" : "ar")} />
      </ScrollView>
    </SafeAreaView>
  );
}
